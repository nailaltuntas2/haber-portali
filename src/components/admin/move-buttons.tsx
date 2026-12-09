import { moveAction } from "@/app/admin/_actions/structure";

export function MoveButtons({ model, id }: { model: string; id: string }) {
  return (
    <div className="flex gap-1">
      {(["up", "down"] as const).map((dir) => (
        <form key={dir} action={moveAction}>
          <input type="hidden" name="model" value={model} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="dir" value={dir} />
          <button aria-label={dir === "up" ? "Yukarı taşı" : "Aşağı taşı"} className="rounded border border-slate-200 px-2 py-0.5 text-xs hover:bg-slate-100">{dir === "up" ? "↑" : "↓"}</button>
        </form>
      ))}
    </div>
  );
}
