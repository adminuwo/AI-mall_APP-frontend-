import { useEffect, useState } from 'react';
import { GestureResponderEvent, Keyboard, Platform } from 'react-native';

let lastTextInputInteractionAt = 0;

/**
 * Records that a TextInput was just touched or focused so the global
 * tap-outside listener does not immediately dismiss the keyboard.
 */
export function markTextInputTouch(): void {
  lastTextInputInteractionAt = Date.now();
}

/**
 * Dismisses the soft keyboard whenever the user taps outside any TextInput.
 */
export function dismissKeyboardOnOutsideTap(_event?: GestureResponderEvent): void {
  if (Platform.OS === 'web') return;
  if (Date.now() - lastTextInputInteractionAt < 120) {
    return;
  }
  Keyboard.dismiss();
}

/**
 * Tracks the active on-screen keyboard height so screens and modals can
 * shift/pad scrollable forms above the keyboard across all Android & iOS phones.
 */
export function useKeyboardHeight(): number {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      const height = event?.endCoordinates?.height;
      setKeyboardHeight(typeof height === 'number' && height > 0 ? height : 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return keyboardHeight;
}
