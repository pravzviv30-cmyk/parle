/** A text field (theme.css .fld): 56 high, border 2, ink when focused, the error colour with a line when wrong. */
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
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const [focused, setFocused] = useState(false);
  const border = error ? c.error : focused ? c.ink : 'transparent';
  const errorId = `${useId()}-error`;
  // iOS has no live regions, so the error is said when it appears (components.tsx Field).
  useEffect(() => {
    if (!error || Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  const webError: Record<string, string> | null = error && Platform.OS === 'web' ? { 'aria-describedby': errorId, 'aria-invalid': 'true' } : null;
  return <View style={{ gap: 6 }}>
    <Text style={[t.bold(14), { color: c.ink }]}>{label}</Text>
    <TextInput accessibilityLabel={label} accessibilityHint={error ?? hint} value={value} onChangeText={onChangeText}
      placeholder={placeholder} placeholderTextColor={c.muted} secureTextEntry={secureTextEntry} keyboardType={keyboardType}
      textContentType={textContentType} autoComplete={autoComplete} autoCapitalize={autoCapitalize} onSubmitEditing={onSubmitEditing} maxLength={maxLength}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} {...webError}
      style={[t.body(16), { minHeight: lookHeights.field, borderRadius: lookRadii.field, borderWidth: lookLines.field, borderColor: border,
        backgroundColor: c.surface, color: c.ink, paddingHorizontal: 16 }]} />
    {error ? <Text nativeID={errorId} accessibilityLiveRegion="polite" style={[t.body(14), { color: c.error }]}>{error}</Text>
      : hint ? <Text style={[t.body(14), { color: c.muted }]}>{hint}</Text> : null}
  </View>;
}
