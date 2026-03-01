import { useState, useCallback } from 'react';
import { Alert } from 'react-native';

export function useErrorHandler() {
  const [error, setError] = useState<Error | null>(null);

  const handleError = useCallback((error: Error, context?: string) => {
    console.error(`Error in ${context || 'component'}:`, error);
    setError(error);
    
    // Show user-friendly error message
    Alert.alert(
      'Something went wrong',
      error.message || 'An unexpected error occurred. Please try again.',
      [
        {
          text: 'Retry',
          onPress: () => setError(null),
        },
        {
          text: 'Dismiss',
          style: 'cancel',
          onPress: () => setError(null),
        },
      ]
    );
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    error,
    handleError,
    clearError,
    hasError: !!error,
  };
}
