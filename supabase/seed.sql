-- Made-up people and questions for local development only.
-- `supabase db reset` loads this on your machine. It never runs on the live site.

insert into public.members (email, full_name, display_name, role, can_reveal) values
  ('mentee1@aucklanduni.ac.nz', 'Mia Example', 'Mia E.', 'mentee', false),
  ('mentee2@aucklanduni.ac.nz', 'Tom Example', 'Tom E.', 'mentee', false),
  ('mentor1@aucklanduni.ac.nz', 'Aria Example', 'Aria E.', 'mentor', false),
  ('mentor2@aucklanduni.ac.nz', 'James Example', 'James E.', 'mentor', false),
  ('exec1@aucklanduni.ac.nz', 'Exec Example', 'Exec E.', 'exec', false),
  ('admin1@aucklanduni.ac.nz', 'Admin Example', 'Admin E.', 'exec', true);

insert into public.pairs (mentor_id, mentee_id)
select mentor.id, mentee.id
from public.members mentor, public.members mentee
where (mentor.email, mentee.email) in (
  ('mentor1@aucklanduni.ac.nz', 'mentee1@aucklanduni.ac.nz'),
  ('mentor2@aucklanduni.ac.nz', 'mentee2@aucklanduni.ac.nz')
);

with new_questions as (
  insert into public.questions (title, body, topic, created_at) values
    ('Should I be applying for internships in second year, or is that too early?', '',
     'careers', now() - interval '2 hours'),
    ('Is it normal to feel behind in SOFTENG 281 if I only started coding last year?',
     'Everyone else in SoftEng seems to have been coding for years and I''m still confused by classes.',
     'courses', now() - interval '2 days'),
    ('I commute and don''t really know anyone yet. How did you make friends?', '',
     'uni-life', now() - interval '3 days')
  returning id
)
insert into public.question_authors (question_id, member_id)
select q.id, m.id from new_questions q, public.members m
where m.email = 'mentee1@aucklanduni.ac.nz';

insert into public.answers (question_id, member_id, shown_name, body, created_at)
select q.id, m.id, m.display_name, a.body, now() - interval '1 day'
from (values
  ('Is it normal%', 'mentor2@aucklanduni.ac.nz',
   'Completely normal. Ask for help in the labs, they get that question every week.'),
  ('Is it normal%', 'mentor1@aucklanduni.ac.nz',
   'Sketch the classes and how they talk to each other before you write any code. It feels slow but it works.'),
  ('I commute%', 'mentor1@aucklanduni.ac.nz',
   'Sit with the same people in labs for three weeks in a row. That was honestly it for me.')
) as a (title, email, body)
join public.questions q on q.title like a.title
join public.members m on m.email = a.email;

insert into public.me_toos (question_id, member_id)
select q.id, m.id from public.questions q, public.members m
where q.title like 'Is it normal%' and m.role <> 'exec' and m.email <> 'mentee1@aucklanduni.ac.nz';

insert into public.events (title, description, location, starts_at, ends_at) values
  ('Mentor mixer', 'Free pizza, and a chance to meet the other mentors.', 'Engineering Atrium',
   now() + interval '7 days', now() + interval '7 days 2 hours');
