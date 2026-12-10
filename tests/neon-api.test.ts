import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  db: null as PGlite | null,
  user: null as null | { id: string; name: string; email: string },
}));

vi.mock("../src/lib/auth/server", () => ({
  getAuth: () => ({ getSession: async () => ({ data: state.user ? { user: state.user } : null, error: null }) }),
}));
vi.mock("../src/lib/server/db", () => ({
  getSql: () => async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const query = strings.reduce((sql, part, index) => sql + (index ? `$${index}` : "") + part, "");
    return (await state.db!.query(query, values)).rows;
  },
}));

import * as profile from "../src/app/api/profile/route";
import * as resources from "../src/app/api/resources/route";
import * as resource from "../src/app/api/resources/[id]/route";
import * as courses from "../src/app/api/courses/[id]/route";
import * as lessons from "../src/app/api/lessons/[id]/route";
import * as progress from "../src/app/api/courses/[id]/progress/route";
import * as documents from "../src/app/api/resources/[id]/document/route";

const userA = { id: "auth-user-a", name: "Ana", email: "ana@example.test" };
const userB = { id: "auth-user-b", name: "Bruno", email: "bruno@example.test" };
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const request = (method = "GET", body?: unknown, origin = "https://blog.test") => new Request("https://blog.test/api/test", {
  method, headers: { "content-type": "application/json", origin },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
async function createResource(tipo = "curso", extra: Record<string, unknown> = {}) {
  const response = await resources.POST(request("POST", { titulo: "Mi recurso", tipo, ...extra }));
  expect(response.status).toBe(201);
  return response.json();
}
async function createLesson(id: string) {
  const response = await courses.POST(request("POST", { titulo: "Introducción", duracion_minutos: 10, orden: 1 }), context(id));
  expect(response.status).toBe(201);
  return response.json();
}

beforeAll(async () => {
  state.db = new PGlite();
  await state.db.exec(await readFile(new URL("../neon/schema.sql", import.meta.url), "utf8"));
  await state.db.exec(await readFile(new URL("../neon/002-documentos.sql", import.meta.url), "utf8"));
});
beforeEach(async () => {
  await state.db!.exec("truncate public.perfiles cascade");
  state.user = userA;
});
afterAll(async () => { await state.db?.close(); });

describe("API con PostgreSQL real en memoria", () => {
  it("rechaza operaciones sin sesión y no crea perfiles anónimos", async () => {
    state.user = null;
    expect((await profile.GET()).status).toBe(401);
    expect((await resources.GET()).status).toBe(401);
    expect((await resources.POST(request("POST", { titulo: "X", tipo: "curso" }))).status).toBe(401);
    const result = await state.db!.query("select count(*)::integer as n from public.perfiles");
    expect(result.rows).toEqual([{ n: 0 }]);
  });

  it("crea un perfil y reutiliza su UUID para la misma identidad de Auth", async () => {
    const first = await (await profile.GET()).json();
    const second = await (await profile.GET()).json();
    expect(first.id).toBe(second.id);
    expect(first.nombre_completo).toBe("Ana");
    expect(first.id).not.toBe(userA.id);
    state.user = userB;
    expect((await (await profile.GET()).json()).id).not.toBe(first.id);
  });

  it("ignora owner_id del navegador y guarda títulos como parámetros SQL", async () => {
    const payload = "'); drop table public.recursos; --";
    const created = await createResource("video", { owner_id: "forjado", titulo: payload });
    expect(created.owner_id).toBe((await (await profile.GET()).json()).id);
    const all = await (await resources.GET()).json();
    expect(all).toHaveLength(1);
    expect(all[0].titulo).toBe(payload);
  });

  it("impide a otro usuario leer, editar, borrar o agregar lecciones a un recurso", async () => {
    const created = await createResource();
    const lesson = await createLesson(created.id);
    state.user = userB;
    expect(await (await resources.GET()).json()).toEqual([]);
    expect((await resource.GET(request(), context(created.id))).status).toBe(404);
    expect((await resource.PATCH(request("PATCH", { titulo: "Ajeno", tipo: "curso" }), context(created.id))).status).toBe(404);
    expect((await resource.DELETE(request("DELETE"), context(created.id))).status).toBe(404);
    expect((await courses.GET(request(), context(created.id))).status).toBe(404);
    expect((await courses.POST(request("POST", { titulo: "Ajeno", duracion_minutos: 5, orden: 2 }), context(created.id))).status).toBe(404);
    expect((await lessons.DELETE(request("DELETE"), context(lesson.id))).status).toBe(404);
  });

  it("guarda progreso propio, permite desmarcarlo y rechaza lecciones de otro curso", async () => {
    const course = await createResource();
    const lesson = await createLesson(course.id);
    const otherCourse = await createResource();
    const forged = { leccion_id: lesson.id, completada: true, user_id: "forjado" };
    expect((await progress.PUT(request("PUT", forged), context(otherCourse.id))).status).toBe(404);
    expect((await progress.PUT(request("PUT", forged), context(course.id))).status).toBe(200);
    expect((await (await courses.GET(request(), context(course.id))).json()).completedLessonIds).toEqual([lesson.id]);
    state.user = userB;
    expect((await progress.PUT(request("PUT", forged), context(course.id))).status).toBe(404);
    state.user = userA;
    expect((await progress.PUT(request("PUT", { ...forged, completada: false }), context(course.id))).status).toBe(200);
    expect((await (await courses.GET(request(), context(course.id))).json()).completedLessonIds).toEqual([]);
  });

  it("persiste documentos privados y los elimina en cascada con el recurso", async () => {
    const doc = await createResource("documento");
    expect(await (await documents.GET(request(), context(doc.id))).json()).toEqual({ contenido: null });
    expect((await documents.PUT(request("PUT", { contenido: "<h1>Notas</h1>" }), context(doc.id))).status).toBe(200);
    expect(await (await documents.GET(request(), context(doc.id))).json()).toEqual({ contenido: "<h1>Notas</h1>" });
    state.user = userB;
    expect((await documents.GET(request(), context(doc.id))).status).toBe(404);
    expect((await documents.PUT(request("PUT", { contenido: "Ajeno" }), context(doc.id))).status).toBe(404);
    state.user = userA;
    expect((await resource.DELETE(request("DELETE"), context(doc.id))).status).toBe(200);
    expect((await state.db!.query("select * from public.documentos")).rows).toEqual([]);
  });

  it("rechaza orígenes externos, UUID inválidos, tipos desconocidos y URLs peligrosas", async () => {
    expect((await resources.POST(request("POST", {}, "https://ajeno.test"))).status).toBe(403);
    expect((await resource.GET(request(), context("no-es-uuid"))).status).toBe(400);
    expect((await resources.POST(request("POST", { titulo: "X", tipo: "otro" }))).status).toBe(400);
    expect((await resources.POST(request("POST", { titulo: "X", tipo: "video", url: "javascript:alert(1)" }))).status).toBe(400);
  });

  it("reaplica la migración de documentos sin borrar contenido", async () => {
    const doc = await createResource("documento");
    await documents.PUT(request("PUT", { contenido: "Contenido persistido" }), context(doc.id));
    await state.db!.exec(await readFile(new URL("../neon/002-documentos.sql", import.meta.url), "utf8"));
    expect((await (await documents.GET(request(), context(doc.id))).json()).contenido).toBe("Contenido persistido");
  });
});
