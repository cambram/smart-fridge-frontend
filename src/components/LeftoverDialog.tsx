import { useState, type FormEvent } from "react";
import { useAddLeftover, type Location } from "../api/queries";
import { cap } from "../format";
import { useModal } from "./useModal";

const LOCATIONS: Location[] = ["fridge", "freezer"];

type Props = { onClose: () => void; onAdded: (msg: string) => void };

export default function LeftoverDialog({ onClose, onAdded }: Props) {
  const ref = useModal();
  const add = useAddLeftover();
  const [name, setName] = useState("");
  const [loc, setLoc] = useState<Location>("fridge");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const dish = name.trim();
    if (!dish) return setError('Name the dish, e.g. "Butter chicken".');
    try {
      await add.mutateAsync({ name: dish, location: loc });
      onAdded(`Added leftover ${dish} to ${loc}`);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="dlg-h">
          <h3>Add leftovers</h3>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="dlg-b">
          {error && <p className="err" role="alert">{error}</p>}
          <label className="f">Dish
            <input placeholder="e.g. Butter chicken" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </label>
          <nav className="chips" aria-label="Where">
            {LOCATIONS.map((l) => (
              <button type="button" key={l} className="chip" aria-pressed={l === loc} onClick={() => setLoc(l)}>{cap(l)}</button>
            ))}
          </nav>
          <p className="hint">Counted in days old from today. Leftovers stay out of the library.</p>
        </div>
        <div className="dlg-f">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={add.isPending}>Add</button>
        </div>
      </form>
    </dialog>
  );
}
