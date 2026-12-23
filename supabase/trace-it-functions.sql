CREATE UNIQUE INDEX IF NOT EXISTS students_student_code_unique
  ON public.students (student_code);

CREATE UNIQUE INDEX IF NOT EXISTS games_game_number_unique
  ON public.games (game_number);

CREATE UNIQUE INDEX IF NOT EXISTS submissions_student_game_unique
  ON public.submissions (student_id, game_id);

CREATE OR REPLACE FUNCTION public.traceit_check_in(
  p_student_code text,
  p_full_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_student public.students;
  v_group_name text;
BEGIN
  IF p_student_code IS NULL OR p_student_code !~ '^[0-9]{8,12}$' THEN
    RAISE EXCEPTION 'MSSV phải gồm 8–12 chữ số.';
  END IF;
  IF p_full_name IS NULL OR length(btrim(p_full_name)) = 0 OR length(btrim(p_full_name)) > 120 THEN
    RAISE EXCEPTION 'Vui lòng nhập họ tên hợp lệ.';
  END IF;

  PERFORM pg_advisory_xact_lock(741028, 300);

  SELECT * INTO v_student
  FROM public.students
  WHERE student_code = p_student_code;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'id', v_student.id,
      'student_code', v_student.student_code,
      'full_name', v_student.full_name,
      'group_name', v_student.group_name,
      'total_score', v_student.total_score
    );
  END IF;

  SELECT groups.group_name INTO v_group_name
  FROM unnest(ARRAY[
    'Vùng nguyên liệu',
    'Nhà máy',
    'Kho vận',
    'Kênh bán online',
    'Kênh bán truyền thống',
    'Người tiêu dùng'
  ]) WITH ORDINALITY AS groups(group_name, position)
  LEFT JOIN public.students AS students
    ON students.group_name = groups.group_name
  GROUP BY groups.group_name, groups.position
  ORDER BY count(students.id), groups.position
  LIMIT 1;

  INSERT INTO public.students (student_code, full_name, group_name, total_score)
  VALUES (p_student_code, btrim(p_full_name), v_group_name, 0)
  RETURNING * INTO v_student;

  RETURN jsonb_build_object(
    'id', v_student.id,
    'student_code', v_student.student_code,
    'full_name', v_student.full_name,
    'group_name', v_student.group_name,
    'total_score', v_student.total_score
  );
END;
$$;

REVOKE ALL ON FUNCTION public.traceit_check_in(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.traceit_check_in(text, text) TO anon, authenticated;
