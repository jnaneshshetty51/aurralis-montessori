-- Set up Database Webhooks (Triggers) around notifications

-- Create a function that calls a hypothetical 'send-push-notification' Edge Function
CREATE OR REPLACE FUNCTION public.handle_new_activity_post()
RETURNS TRIGGER AS $$
BEGIN
  -- We don't have the edge function URL yet, but this is how you would call it:
  -- PERFORM net.http_post(
  --     url:='https://dxduzwhtwvlivkxcezrq.supabase.co/functions/v1/send-push',
  --     headers:=jsonb_build_object('Content-Type', 'application/json', 'Authorization', current_setting('request.jwt.env', true)),
  --     body:=jsonb_build_object('record', row_to_json(NEW))
  -- );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new Activity Posts
DROP TRIGGER IF EXISTS on_activity_post_created ON public.activity_posts;
CREATE TRIGGER on_activity_post_created
  AFTER INSERT ON public.activity_posts
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_activity_post();


-- Trigger for Attendance Marked
CREATE OR REPLACE FUNCTION public.handle_attendance_marked()
RETURNS TRIGGER AS $$
BEGIN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_attendance_marked ON public.attendance;
CREATE TRIGGER on_attendance_marked
  AFTER INSERT ON public.attendance
  FOR EACH ROW EXECUTE FUNCTION public.handle_attendance_marked();


-- Trigger for New Chat Message
CREATE OR REPLACE FUNCTION public.handle_new_chat_message()
RETURNS TRIGGER AS $$
BEGIN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_chat_message_created ON public.chat_messages;
CREATE TRIGGER on_chat_message_created
  AFTER INSERT ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_chat_message();


-- Trigger for Approval Request Created
CREATE OR REPLACE FUNCTION public.handle_approval_created()
RETURNS TRIGGER AS $$
BEGIN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_approval_created ON public.approvals;
CREATE TRIGGER on_approval_created
  AFTER INSERT ON public.approvals
  FOR EACH ROW EXECUTE FUNCTION public.handle_approval_created();

