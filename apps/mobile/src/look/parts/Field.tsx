/** A text field (MIX.md .fld, Holo since MF): 58 high, radius 18, outlined in 2 points of ink, 3 when focused, the error colour with a line when wrong. */
import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Platform, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { lookText } from './text.ts';

export function Field({ label, value, onChangeText, placeholder, error, hint, secureTextEntry, keyboardType, textContentType, autoComplete, autoCapitalize, onSubmitEditing, maxLength }: {
  label: string; value: string; onChangeText: (text: string) => void; placeholder?: string;
  error?: string; hint?: string; secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType']; textContentType?: TextInputProps['textContentType'];
  autoComplete?: TextInputProps['autoComplete']; autoCapitalize?: TextInputProps['autoCapitalize'];
  /** The most characters the field takes (S3). */ maxLength?: number;
  onSubmitEditing?: () => void;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  const [focused, setFocused] = useState(false);
  const width = focused ? lookLines.field + 1 : lookLines.field;
  const border = error ? c.error : c.ink;
  const errorId = `${useId()}-error`;
  // iOS has no live regions, so the error is said when it appears (components.tsx Field).
  useEffect(() => {
    if (!error || Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  const webError: Record<string, string> | null = error && Platform.OS === 'web' ? { 'aria-describedby': errorId, 'aria-invalid': 'true' } : null;
  return <View style={{ gap: 6 }}>
    <Text style={[t.bold('small'), { color: c.ink }]}>{label}</Text>
    <TextInput accessibilityLabel={label} accessibilityHint={error ?? hint} value={value} onChangeText={onChangeText}
      placeholder={placeholder} placeholderTextColor={c.muted} secureTextEntry={secureTextEntry} keyboardType={keyboardType}
      textContentType={textContentType} autoComplete={autoComplete} autoCapitalize={autoCapitalize} onSubmitEditing={onSubmitEditing} maxLength={maxLength}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} {...webError}
      style={[t.body('body'), { minHeight: lookHeights.field, borderRadius: lookRadii.field, borderWidth: width, borderColor: border,
        backgroundColor: c.surface, color: c.ink, paddingHorizontal: 18 - width }]} />
    {error ? <Text nativeID={errorId} accessibilityLiveRegion="polite" style={[t.body('small'), { color: c.error }]}>{error}</Text>
      : hint ? <Text style={[t.body('small'), { color: c.muted }]}>{hint}</Text> : null}
  </View>;
}
