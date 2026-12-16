import Image from "next/image";
import styles from "./ProjectArt.module.scss";
import type { Project } from "./data";

/** A project's cover, or a typographic tile when it has none. */
export function ProjectArt({
  project,
  index,
  sizes = "(max-width: 760px) 100vw, 60vw",
  priority = false,
  className = "",
}: {
  project: Project;
  index?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`${styles.art} ${className}`}>
      {project.image ? (
        <Image
          src={project.image}
          alt={`${project.name}: screenshot`}
          fill
          sizes={sizes}
          priority={priority}
          className={styles.img}
        />
      ) : (
        <div className={styles.tile} aria-hidden>
          <span className={styles.tileKind}>{project.kind}</span>
          <span className={styles.tileName}>{project.name}</span>
          {index !== undefined && <span className={styles.tileN}>{String(index + 1).padStart(2, "0")}</span>}
        </div>
      )}
    </div>
  );
}
