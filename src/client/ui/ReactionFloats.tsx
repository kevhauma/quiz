export const ReactionFloats = ({ floats }: { floats: { id: number; emoji: string; x: number }[] }) => (
  <div className="mq-floats" aria-hidden="true">
    {floats.map((f) => (
      <span key={f.id} style={{ left: `${f.x}%` }}>
        {f.emoji}
      </span>
    ))}
  </div>
);
