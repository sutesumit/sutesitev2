import React from 'react';

/** Renders a key label like "[ctrl]" with its brackets dimmed, the way the ASCII keyboards draw keycaps. */
export const BracketLabel = ({ label }: { label: string }): React.JSX.Element => {
  if (!(label.startsWith('[') && label.endsWith(']'))) return <>{label}</>;
  return (
    <>
      <span className="opacity-30">[</span>
      {label.slice(1, -1)}
      <span className="opacity-30">]</span>
    </>
  );
};
