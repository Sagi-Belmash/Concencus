import { Linking, Platform, Text, type TextProps } from 'react-native';
import { linkify } from '../lib/linkify';

type Props = Omit<TextProps, 'children'> & { children: string; className?: string };

/** User text: plain text with tappable URLs. Never renders HTML. */
export function LinkifiedText({ children, className, style, ...rest }: Props) {
  return (
    <Text className={`font-sans ${className ?? ''}`} style={[{ writingDirection: 'auto' }, style]} {...rest}>
      {linkify(children).map((seg, i) => {
        if (!seg.href) return seg.text;
        const href = seg.href;
        // react-native-web renders href as a real <a>, so hover, new tab and "copy link" work.
        const link =
          Platform.OS === 'web'
            ? { href, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } }
            : { onPress: () => void Linking.openURL(href) };
        return (
          // The web gives nested text its own default font too, so the link says the family again.
          <Text key={i} accessibilityRole="link" className="font-sans text-sideA underline" {...link}>
            {seg.text}
          </Text>
        );
      })}
    </Text>
  );
}
