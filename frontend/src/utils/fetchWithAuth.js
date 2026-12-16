// fetchWithAuth.js — zero imports

// If several requests get a 401 at the same moment, they all wait on the
// same refresh instead of each starting their own. The server rotates the
// refresh token on every refresh, so one refresh at a time is cleaner.
let refreshPromise = null;

const refreshSession = () => {
    if (!refreshPromise) {
        refreshPromise = fetch("/api/auth/refresh-token", {
            method: "POST",
            credentials: "include"
        })
            .then((res) => res.ok)
            .catch(() => false)
            .finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
};

export const fetchWithAuth = async (url, options = {}) => {
    let res = await fetch(url, { ...options, credentials: "include" });

    if (res.status === 401) {
        const refreshed = await refreshSession();

        if (refreshed) {
            res = await fetch(url, { ...options, credentials: "include" });
        } else {
            // emit event — stores listen and react
            window.dispatchEvent(new CustomEvent("auth:expired"));
        }
    }

    return res;
};
