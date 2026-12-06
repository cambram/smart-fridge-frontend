export default function App() {
  return (
    <div className="app">
      <section className="main" aria-label="Inventory">
        <header className="top">
          <span className="status"><span className="dot grey" />Scanner</span>
          <h1>Brammer kitchen</h1>
          <span className="status"><span className="dot" />Live</span>
        </header>
        <div className="searchrow">
          <label className="search">
            <span className="sr">Search</span>
            <input placeholder="Find an item…" autoComplete="off" />
          </label>
        </div>
        <nav className="chips" aria-label="Location">
          {["Fridge", "Freezer", "Pantry"].map((l) => (
            <button key={l} className="chip" aria-pressed={l === "Fridge"}>{l}</button>
          ))}
        </nav>
        <div className="scroll"><div className="empty"><b>Nothing in stock</b>Scan an item.</div></div>
        <nav className="bottom" aria-label="Sections">
          <button className="tab" aria-current="page">Inventory</button>
          <button className="tab">Needs details</button>
        </nav>
      </section>
      <aside className="side" aria-label="Scanner">
        <div className="side-h"><h2>Scanning</h2></div>
      </aside>
    </div>
  );
}
