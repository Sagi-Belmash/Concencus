import { Linking, Text, type TextProps } from 'react-native';

const URL_RE = /(https?:\/\/[^\s]*[^\s.,;:!?)\]'"])/g;

type Props = Omit<TextProps, 'children'> & { children: string; className?: string };

/** User text: plain text with tappable URLs. Never renders HTML. */
export function LinkifiedText({ children, className, style, ...rest }: Props) {
  const parts = children.split(URL_RE);
  return (
    <Text className={className} style={[{ writingDirection: 'auto' }, style]} {...rest}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} className="text-primary underline" onPress={() => void Linking.openURL(part)}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}
