// One place for the auth cookie settings, used by sign in, sign up,
// refresh and logout.
const baseCookie = () => ({
  httpOnly: true,                                 // not readable from JavaScript (XSS)
  secure: process.env.NODE_ENV === "production",  // HTTPS only in production
  sameSite: "strict",                             // not sent from other sites (CSRF)
});

export const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000;           // 15 minutes
export const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const setAccessCookie = (res, accessToken) => {
  res.cookie("accessToken", accessToken, { ...baseCookie(), maxAge: ACCESS_TOKEN_MAX_AGE_MS });
};

export const setRefreshCookie = (res, refreshToken) => {
  res.cookie("refreshToken", refreshToken, { ...baseCookie(), maxAge: REFRESH_TOKEN_MAX_AGE_MS });
};

export const setAuthCookies = (res, accessToken, refreshToken) => {
  setAccessCookie(res, accessToken);
  setRefreshCookie(res, refreshToken);
};

export const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", baseCookie());
  res.clearCookie("refreshToken", baseCookie());
};
