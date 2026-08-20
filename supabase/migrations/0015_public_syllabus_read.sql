-- ============================================================================
-- 0015_public_syllabus_read.sql
-- Fix: no RLS policy let an anonymous/non-enrolled visitor read
-- modules/submodules/lessons at all (only `lessons_select_preview_public`
-- covered individual preview lessons; the rest required staff or active
-- enrollment). This broke App Flow PUB-02's explicit spec: the public
-- course-detail page shows the full syllabus tree with locked lessons
-- visible (title + lock icon), not just preview ones.
--
-- Mirrors courses_select_public's existing condition (0002) onto the tree:
-- readable by anyone when the parent course is published (status in
-- active/deactivated) and not soft-deleted. Lesson *content* stays gated --
-- content_blocks' existing RLS is unchanged, so a locked lesson's title is
-- visible but its blocks are not.
-- ============================================================================

create policy modules_select_public on modules
  for select using (
    deleted_at is null
    and exists (
      select 1 from courses c
      where c.id = course_id and c.status in ('active', 'deactivated') and c.deleted_at is null
    )
  );

create policy submodules_select_public on submodules
  for select using (
    deleted_at is null
    and exists (
      select 1 from modules m join courses c on c.id = m.course_id
      where m.id = module_id and m.deleted_at is null
        and c.status in ('active', 'deactivated') and c.deleted_at is null
    )
  );

create policy lessons_select_public on lessons
  for select using (
    deleted_at is null
    and exists (
      select 1 from submodules s
      join modules m on m.id = s.module_id
      join courses c on c.id = m.course_id
      where s.id = submodule_id and s.deleted_at is null and m.deleted_at is null
        and c.status in ('active', 'deactivated') and c.deleted_at is null
    )
  );
