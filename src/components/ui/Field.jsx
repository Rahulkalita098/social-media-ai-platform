// Accessible labelled control (input, textarea or select). Label bound by id;
// error/hint linked via aria-describedby.
export default function Field({ id, label, error, hint, as: Tag = "input", children, ...props }) {
  const descId = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-2">{label}</label>
      <Tag id={id} className="ds-input" aria-invalid={!!error} aria-describedby={descId} {...props}>{children}</Tag>
      {error ? <p id={`${id}-err`} className="text-sm mt-2" style={{ color: "var(--c-err)" }}>{error}</p>
             : hint ? <p id={`${id}-hint`} className="text-xs mt-2" style={{ color: "var(--muted)" }}>{hint}</p> : null}
    </div>
  );
}
