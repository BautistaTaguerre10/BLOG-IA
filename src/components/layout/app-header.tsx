import { LogOut, Menu, Moon, Plus, Sun, X } from "lucide-react";

type AppHeaderProps = {
  displayName: string;
  menuOpen: boolean;
  nightMode: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
  onThemeToggle: () => void;
  onNewResource: () => void;
  onSignOut: () => void;
};

export function AppHeader({
  displayName,
  menuOpen,
  nightMode,
  onMenuToggle,
  onMenuClose,
  onThemeToggle,
  onNewResource,
  onSignOut,
}: AppHeaderProps) {
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="topbar">
      <a className="brand" href="#inicio">
        <span className="brand-mark-2">
          <img src="/favicon.png" alt="Blog IA" width={30} height={30} />
        </span>
        <span>Blog IA</span>
      </a>

      <nav className={`main-nav ${menuOpen ? "is-open" : ""}`}>
        <a className="active" href="#inicio" onClick={onMenuClose}>
          Inicio
        </a>
        <a href="#biblioteca" onClick={onMenuClose}>
          Biblioteca
        </a>
        <button className="nav-logout" onClick={onSignOut}>
          <LogOut size={17} /> Cerrar sesión
        </button>
      </nav>

      <div className="topbar-actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={onThemeToggle}
          aria-label={nightMode ? "Activar modo claro" : "Activar modo noche"}
          title={nightMode ? "Modo claro" : "Modo noche"}
          aria-pressed={nightMode}
        >
          {nightMode ? <Sun size={19} /> : <Moon size={19} />}
          <span>{nightMode ? "Modo claro" : "Modo noche"}</span>
        </button>
        <button
          className="button button-primary desktop-add"
          onClick={onNewResource}
        >
          <Plus size={18} /> Nuevo recurso
        </button>
        <button
          className="button button-ghost desktop-logout"
          onClick={onSignOut}
        >
          <LogOut size={17} /> Cerrar sesión
        </button>
        <span className="avatar" title={displayName}>
          {initial}
        </span>
        <button
          className="menu-toggle"
          onClick={onMenuToggle}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
