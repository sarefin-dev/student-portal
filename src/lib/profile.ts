export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "instructor" | "student";
  status: "active" | "suspended";
};

export function dashboardPathForRole(role: Profile["role"]): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "instructor":
      return "/instructor";
    case "student":
    default:
      return "/dashboard";
  }
}
