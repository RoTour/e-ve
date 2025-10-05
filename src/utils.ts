export async function retryIfFailed<T>(promiseFn: () => Promise<T>, nbOfRetries: number): Promise<T> {
  for (let i = 0; i < nbOfRetries; i++) {
    try {
      return await promiseFn();
    } catch (error) {
      if (i === nbOfRetries - 1) throw error;
    }
  }
  throw new Error('Retry limit reached');
}