import { useState } from "react";
import { toast } from "sonner";
import { Button, Drawer, DrawerBody, DrawerContent, DrawerFooter, DrawerHeader, DrawerOverlay, DrawerTitle, Label } from "@/components/ui";
import { RequestMethod } from "@/data/constants/methods";
import { useMutationApi, useQueryApi } from "@/hooks";
import type { UserManagement } from "../../data/models";

interface Option {
  id: number;
  title?: string;
  plan_name?: string;
}

function rowsFrom(response: unknown): Option[] {
  if (!response || typeof response !== "object") return [];
  const data = (response as { data?: Option[] | { data?: Option[] } }).data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.data)) return data.data;
  return [];
}

const GrantCourseDrawer = ({
  user,
  onClose,
}: {
  user: UserManagement | null;
  onClose: () => void;
}) => {
  const [courseId, setCourseId] = useState("");
  const [planId, setPlanId] = useState("");
  const coursesQuery = useQueryApi<Option[]>({
    queryKey: ["course", "grant", "courses"],
    url: "/courses?per_page=100",
    method: RequestMethod.GET,
    options: { enabled: user != null },
  });
  const plansQuery = useQueryApi<Option[]>({
    queryKey: ["course", "grant", "plans"],
    url: "/subscription-plans?per_page=100",
    method: RequestMethod.GET,
    options: { enabled: user != null },
  });
  const grant = useMutationApi({
    url: "/student-subscriptions/grant",
    method: RequestMethod.POST,
    invalidateKeys: [["course", "entity", "student-subscriptions"]],
  });

  const courses = rowsFrom(coursesQuery.data);
  const plans = rowsFrom(plansQuery.data);

  const submit = async () => {
    if (user == null || !courseId || !planId) {
      toast.error("Choose a course and a plan.");
      return;
    }
    try {
      await grant.mutateAsync({
        user_id: user.id,
        course_id: Number(courseId),
        plan_id: Number(planId),
      });
      setCourseId("");
      setPlanId("");
      onClose();
    } catch {
      // callApi shows the error
    }
  };

  return (
    <Drawer open={user != null} onClose={onClose}>
      <DrawerOverlay />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Grant course</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="space-y-3">
          <p className="text-sm text-muted-foreground">{user?.name}</p>
          <div className="space-y-1.5">
            <Label htmlFor="grant-course">Course</Label>
            <select
              id="grant-course"
              className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-[#071437] [color-scheme:light]"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
            >
              <option value="">Select</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.title || `Course ${course.id}`}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="grant-plan">Plan</Label>
            <select
              id="grant-plan"
              className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-[#071437] [color-scheme:light]"
              value={planId}
              onChange={(event) => setPlanId(event.target.value)}
            >
              <option value="">Select</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.plan_name || plan.title || `Plan ${plan.id}`}</option>
              ))}
            </select>
          </div>
        </DrawerBody>
        <DrawerFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" loading={grant.isPending} onClick={() => void submit()}>Grant course</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default GrantCourseDrawer;
