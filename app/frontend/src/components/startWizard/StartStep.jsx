export default function StartStep({ onNoData, onDemo, setSlot }) {
  return (
    <section data-wiz-step="start" className="space-y-4">
      <div ref={setSlot} />
      {(onNoData || onDemo) && (
        <p className="flex flex-wrap items-center gap-4">
          {onNoData && <button data-variant="secondary" type="button" data-wiz-no-data="" onClick={onNoData} className="inline-flex min-h-6 items-center text-sm font-semibold text-db-red-fg underline">Try it on sample tables</button>}
          {onDemo && <button data-variant="secondary" type="button" data-wiz-demo="" onClick={onDemo} className="inline-flex min-h-6 items-center text-sm font-semibold text-db-red-fg underline">See Demo</button>}
        </p>
      )}
    </section>
  );
}
