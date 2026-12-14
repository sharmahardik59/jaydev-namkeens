import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';

export const telemetry = {
  logEvent: async (name: string, params?: Record<string, string | number>) => {
    try {
      await analytics().logEvent(name, params);
    } catch {
      // Non-blocking telemetry
    }
  },
  recordError: (error: Error, context: string) => {
    crashlytics().log(context);
    crashlytics().recordError(error);
  },
};
