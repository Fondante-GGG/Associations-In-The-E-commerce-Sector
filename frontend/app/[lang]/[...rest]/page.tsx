import { notFound } from "next/navigation";

/** Любой неизвестный адрес внутри языка ведёт на локализованную 404. */
export default function Rest(): never {
  notFound();
}
