import React from 'react';

const BrandMark: React.FC = () => (
  <span className="flex items-center gap-2" aria-hidden="true">
    <span className="font-mono text-base font-semibold tracking-tighter text-accent-text">&gt;_</span>
    <span className="text-base font-semibold tracking-tight text-fg">HackMatch</span>
  </span>
);

export default BrandMark;
