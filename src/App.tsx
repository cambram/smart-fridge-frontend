import Header from "./components/Header";
import { useLiveEvents } from "./useLiveEvents";

export default function App() {
  const live = useLiveEvents();
  return (
    <div className="app">
      <section className="main" aria-label="Inventory">
        <Header live={live} />
        <div className="scroll"><div className="empty"><b>Nothing in stock</b>Scan an item.</div></div>
      </section>
      <aside className="side" aria-label="Scanner">
        <div className="side-h"><h2>Scanning</h2></div>
      </aside>
    </div>
  );
}
