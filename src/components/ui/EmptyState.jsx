export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="ds-panel p-10 text-center space-y-3">
      {Icon && <span className="ds-well grid place-items-center w-14 h-14 mx-auto" style={{ color: "var(--accent)" }}><Icon size={24} /></span>}
      <h3 className="text-lg font-medium">{title}</h3>
      {text && <p className="text-sm" style={{ color: "var(--muted)" }}>{text}</p>}
      {action}
    </div>
  );
}
