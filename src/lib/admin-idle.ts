export const adminIdleDuration = 30 * 60 * 1000;
export const adminIdleCookie = "portfolio-admin-idle";
export const adminExpiredLogin = "/admin/login?expired=1";

export function readAdminIdleDeadline(value: string | undefined) {
  const deadline = Number(value);
  return Number.isSafeInteger(deadline) && deadline > 0 ? deadline : null;
}
