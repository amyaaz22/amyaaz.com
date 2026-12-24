import DeskEngine from './DeskEngine';

/* Study: the opening only. */
export default function Desk() {
  return (
    <main className="dk" id="dk">
      <canvas className="dk-c" id="dk-c" role="img" aria-label="A desk in Mauritius seen from above, covered in invoices, stock sheets, forms and notes. As you scroll, everything is put in order around a card with the name Amyaaz Aumeer." />
      <h1 className="dk-h">Amyaaz Aumeer, digital solutions architect in Mauritius</h1>
      <p className="dk-now" id="dk-now" />
      <label className="dk-hour"><span>See another hour</span><input id="dk-hour" type="range" min="0" max="1439" step="5" /></label>
      <DeskEngine />
    </main>
  );
}
