-- Create schedules table for class scheduling
CREATE TABLE public.schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
  room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;

-- RLS policies for schedules
CREATE POLICY "Staff can view schedules" ON public.schedules FOR SELECT USING (is_staff(auth.uid()));
CREATE POLICY "Staff can insert schedules" ON public.schedules FOR INSERT WITH CHECK (is_staff(auth.uid()));
CREATE POLICY "Staff can update schedules" ON public.schedules FOR UPDATE USING (is_staff(auth.uid()));
CREATE POLICY "Staff can delete schedules" ON public.schedules FOR DELETE USING (is_staff(auth.uid()));

-- Create transactions table for financial tracking
CREATE TYPE public.transaction_type AS ENUM ('income', 'expense');

CREATE TABLE public.transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type transaction_type NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT NOT NULL,
  category TEXT,
  student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE SET NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'overdue', 'cancelled')),
  payment_method TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for transactions
CREATE POLICY "Staff can view transactions" ON public.transactions FOR SELECT USING (is_staff(auth.uid()));
CREATE POLICY "Staff can insert transactions" ON public.transactions FOR INSERT WITH CHECK (is_staff(auth.uid()));
CREATE POLICY "Staff can update transactions" ON public.transactions FOR UPDATE USING (is_staff(auth.uid()));
CREATE POLICY "Staff can delete transactions" ON public.transactions FOR DELETE USING (is_staff(auth.uid()));

-- Create attendance table for tracking
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  schedule_id UUID REFERENCES public.schedules(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'excused')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- RLS policies for attendance
CREATE POLICY "Staff can view attendance" ON public.attendance FOR SELECT USING (is_staff(auth.uid()));
CREATE POLICY "Staff can insert attendance" ON public.attendance FOR INSERT WITH CHECK (is_staff(auth.uid()));
CREATE POLICY "Staff can update attendance" ON public.attendance FOR UPDATE USING (is_staff(auth.uid()));
CREATE POLICY "Staff can delete attendance" ON public.attendance FOR DELETE USING (is_staff(auth.uid()));

-- Add triggers for updated_at
CREATE TRIGGER update_schedules_updated_at
  BEFORE UPDATE ON public.schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();