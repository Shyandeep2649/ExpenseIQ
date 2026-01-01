
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ngqozxutyxhpyezzzhup.supabase.co';
const supabaseKey = 'sb_publishable_lIbDBGU6BOQx4mPYGQuPRQ_E5Q8-KXr';

export const supabase = createClient(supabaseUrl, supabaseKey);
