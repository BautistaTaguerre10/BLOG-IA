import {
  FileText,
  GraduationCap,
  Video,
} from "lucide-react";
import type { ResourceType } from "@/features/resources/types";

type ResourceTypeIconProps = {
  type: ResourceType;
  size?: number;
};

export function ResourceTypeIcon({
  type,
  size = 18,
}: ResourceTypeIconProps) {
  const iconProps = { size, strokeWidth: 2 };

  switch (type) {
    case "video":
      return <Video {...iconProps} />;
    case "documento":
      return <FileText {...iconProps} />;
    case "curso":
      return <GraduationCap {...iconProps} />;
  }
}
