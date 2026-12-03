const K = 'proedu-token';

export const obtenerToken = (): string | null => {
  try {
    return sessionStorage.getItem(K);
  } catch {
    return null;
  }
};

export const guardarToken = (t: string | null) => {
  try {
    if (t) sessionStorage.setItem(K, t);
    else sessionStorage.removeItem(K);
  } catch {
    // sin almacenamiento disponible
  }
};
