import { Txt } from './Txt';

/** A page's own title for screen readers, where the design shows tabs or a card in its place. */
export function PageTitle({ children, level = 1 }: { children: string; level?: 1 | 2 | 3 }) {
  return (
    <Txt size={24} tone="ink" heading={level} className="absolute h-[1px] w-[1px] overflow-hidden">
      {children}
    </Txt>
  );
}
