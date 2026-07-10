const STORAGE_KEY = "pra-assistant-state";
const LEGACY_TEACHER_NAME = "Sergio Jodral Estepa";

const EMPTY_STATE = {
  intensity: "media",
  profileIds: [],
  studentInfo: null
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = { ...EMPTY_STATE, ...JSON.parse(raw) };

    if (parsed.studentInfo?.teacher === LEGACY_TEACHER_NAME) {
      parsed.studentInfo = {
        ...parsed.studentInfo,
        teacher: ""
      };
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Si falla el guardado local, la app debe seguir funcionando.
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin accion adicional.
  }
}
