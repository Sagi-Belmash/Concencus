import type { ReactNode } from 'react';
import { forwardRef } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native';
import { webStyle } from './webStyles';

// Spelled out: Tailwind only builds the class names it can see in the source.
const WIDTH = {
  /** A usual page. */
  page: 'max-w-page',
  /** The debate page runs a little narrower so the two columns stay readable. */
  debate: 'max-w-debate',
  /** A form. */
  form: 'max-w-form',
  /** Search results. */
  search: 'max-w-search',
} as const;

export interface PageProps extends Omit<ScrollViewProps, 'style' | 'children' | 'contentContainerStyle'> {
  children: ReactNode;
  width?: keyof typeof WIDTH;
}

/** A screen's scroll area: its content centred in the page width, with the page's own padding. */
export const Page = forwardRef<ScrollViewInstance, PageProps>(function Page({ children, width = 'page', ...rest }, ref) {
  return (
    <ScrollView
      ref={ref}
      className="flex-1"
      style={webStyle({ scrollbarWidth: 'thin' })}
      showsVerticalScrollIndicator={false}
      contentContainerClassName={`mx-auto w-full px-5 pb-16 pt-5 ${WIDTH[width]}`}
      keyboardShouldPersistTaps="handled"
      {...rest}
    >
      {children}
    </ScrollView>
  );
});
