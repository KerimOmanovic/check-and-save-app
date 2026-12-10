const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

export const environment = {
  production: false,
  apiUrl: isLocal ? 'https://localhost:7260' : '',
};
