-- Proposed service catalog for PhysioAtlas.
-- Confirm the clinic offers each service and verify session lengths before running.
-- Safe to run repeatedly: existing service slugs are left unchanged.

WITH seed_services (
  id,
  slug,
  name,
  category,
  short_description,
  full_description,
  who_may_benefit,
  consultation_involves,
  duration_minutes,
  safety_notice,
  icon_name,
  is_popular
) AS (
  VALUES
    (
      'srv-seed-musculoskeletal',
      'musculoskeletal-physiotherapy',
      'Musculoskeletal Physiotherapy',
      'Musculoskeletal',
      'Assessment and care planning for muscle and joint movement concerns.',
      'A physiotherapy consultation to discuss movement-related concerns, daily activities, and goals. The clinician may assess movement and discuss suitable next steps based on the information available.',
      ARRAY['Muscle or joint discomfort', 'Movement or activity limitations', 'People seeking guidance about rehabilitation options'],
      ARRAY['Discussion of symptoms and goals', 'Movement assessment when appropriate', 'Discussion of an individualized care plan'],
      45,
      'This service does not replace emergency assessment. Seek urgent medical care for severe or rapidly worsening symptoms.',
      'Activity',
      TRUE
    ),
    (
      'srv-seed-hand-wrist',
      'hand-and-wrist-physiotherapy',
      'Hand and Wrist Physiotherapy',
      'Hand and Wrist Rehabilitation',
      'Assessment and rehabilitation planning for hand, wrist, and upper-limb function.',
      'A physiotherapy consultation to discuss hand or wrist movement and functional concerns. Assessment and recommendations depend on the person''s needs and any relevant medical or post-operative guidance.',
      ARRAY['Hand or wrist movement limitations', 'Difficulty with everyday hand activities', 'People seeking guidance after an upper-limb injury'],
      ARRAY['Discussion of symptoms and daily activities', 'Hand and wrist movement assessment when appropriate', 'Discussion of suitable next steps'],
      45,
      'Seek urgent medical care for severe injury, deformity, sudden loss of sensation, or rapidly worsening symptoms.',
      'Hand',
      FALSE
    ),
    (
      'srv-seed-sports',
      'sports-injury-rehabilitation',
      'Sports Injury Rehabilitation',
      'Sports Rehabilitation',
      'Rehabilitation planning for sport and exercise-related movement concerns.',
      'A physiotherapy consultation for people returning to sport or exercise after an injury or movement problem. Any assessment, exercise guidance, or return-to-activity plan is tailored by the clinician.',
      ARRAY['Sport or exercise-related injuries', 'Difficulty returning to usual activity', 'People seeking movement and conditioning guidance'],
      ARRAY['Injury and activity history', 'Movement assessment when appropriate', 'Discussion of progressive activity options'],
      45,
      'A physiotherapy consultation cannot rule out every serious injury. Seek urgent care after major trauma, suspected fracture, or severe symptoms.',
      'Dumbbell',
      TRUE
    ),
    (
      'srv-seed-post-operative',
      'post-operative-physiotherapy',
      'Post-operative Physiotherapy',
      'Post-operative Rehabilitation',
      'Rehabilitation guidance following surgery, coordinated with the treating team.',
      'A consultation to discuss movement and rehabilitation after surgery. Recommendations depend on the procedure, recovery stage, and instructions from the surgeon or treating team.',
      ARRAY['People recovering after surgery', 'People needing guidance on mobility during recovery', 'People whose treating team recommends physiotherapy'],
      ARRAY['Review of recovery goals and available instructions', 'Movement assessment within relevant precautions', 'Coordination needs and next-step discussion'],
      45,
      'Follow your surgeon''s post-operative instructions. Contact the treating team promptly about wound concerns, fever, sudden swelling, chest pain, or breathing difficulty.',
      'HeartPulse',
      FALSE
    ),
    (
      'srv-seed-neurological',
      'neurological-physiotherapy',
      'Neurological Physiotherapy',
      'Neurological Rehabilitation',
      'Movement and mobility consultation for people living with neurological conditions.',
      'A physiotherapy consultation to discuss mobility, balance, and functional movement in the context of a neurological condition. Suitability and goals are determined with the individual and their care team.',
      ARRAY['People living with neurological conditions', 'Balance or mobility concerns', 'People seeking support with everyday movement'],
      ARRAY['Discussion of medical and mobility history', 'Functional movement assessment when appropriate', 'Goal and support-needs discussion'],
      45,
      'For sudden facial drooping, weakness, speech difficulty, severe confusion, or sudden loss of coordination, call emergency services immediately.',
      'Brain',
      FALSE
    ),
    (
      'srv-seed-vestibular',
      'vestibular-rehabilitation',
      'Vestibular Rehabilitation',
      'Vestibular and Dizziness Care',
      'Assessment and care planning for dizziness and balance concerns related to movement.',
      'A consultation to discuss dizziness, balance, and movement-triggered symptoms. A clinician determines whether physiotherapy assessment is appropriate and whether medical evaluation is also needed.',
      ARRAY['Dizziness associated with head or body movement', 'Balance concerns', 'People referred for vestibular physiotherapy'],
      ARRAY['Discussion of symptoms and relevant medical history', 'Balance or movement assessment when appropriate', 'Discussion of suitable evaluation and care options'],
      45,
      'Sudden severe dizziness with weakness, facial drooping, speech or vision changes, fainting, or severe headache requires urgent medical care.',
      'Activity',
      FALSE
    ),
    (
      'srv-seed-older-adult',
      'older-adult-mobility-balance',
      'Older Adult Mobility and Balance',
      'Older Adult Care',
      'Movement consultation focused on mobility, balance, and daily activities.',
      'A physiotherapy consultation for older adults who want to discuss mobility, balance, confidence with daily activities, or maintaining physical function. Assessment and recommendations are individualized.',
      ARRAY['Older adults with mobility concerns', 'People wanting to discuss balance', 'People seeking support with everyday physical activities'],
      ARRAY['Discussion of daily activities and goals', 'Mobility and balance assessment when appropriate', 'Discussion of relevant home or community supports'],
      45,
      'A fall with a head injury, severe pain, inability to bear weight, or sudden confusion needs urgent medical assessment.',
      'PersonStanding',
      FALSE
    ),
    (
      'srv-seed-womens-health',
      'womens-health-pelvic-physiotherapy',
      'Women''s Health and Pelvic Physiotherapy',
      'Women''s Health',
      'Confidential consultation about pelvic health and related movement concerns.',
      'A consultation to discuss pelvic health or related movement concerns. The clinician should explain the scope of the service and obtain informed consent before any assessment; internal examination is not assumed.',
      ARRAY['People with pelvic health concerns', 'People seeking guidance during pregnancy or after birth', 'People wanting to discuss pelvic-related movement concerns'],
      ARRAY['Private discussion of concerns and goals', 'Explanation of assessment options and consent', 'Discussion of appropriate next steps'],
      45,
      'This service is not emergency care. Seek urgent medical help for severe pain, heavy bleeding, fainting, or other urgent symptoms.',
      'Heart',
      FALSE
    ),
    (
      'srv-seed-pediatric',
      'pediatric-physiotherapy',
      'Pediatric Physiotherapy',
      'Pediatric Physiotherapy',
      'Movement consultation for children, with a parent or guardian involved.',
      'A consultation to discuss a child''s movement, physical activity, or functional goals. Assessment and recommendations depend on the child''s needs, age, and the clinician''s pediatric qualifications.',
      ARRAY['Children with movement or mobility concerns', 'Families seeking guidance on age-appropriate physical activity', 'Children referred for physiotherapy assessment'],
      ARRAY['Discussion with the parent or guardian', 'Age-appropriate movement assessment when suitable', 'Family goals and next-step discussion'],
      45,
      'A parent or legal guardian should participate. Confirm the clinician is qualified and the service is available for the child''s age and needs.',
      'Baby',
      FALSE
    ),
    (
      'srv-seed-respiratory',
      'respiratory-physiotherapy',
      'Respiratory Physiotherapy',
      'Respiratory Rehabilitation',
      'Consultation about breathing, activity tolerance, and respiratory rehabilitation needs.',
      'A consultation to discuss breathing-related activity limitations and whether respiratory physiotherapy may be appropriate. Assessment and care planning depend on the person''s condition and treating team.',
      ARRAY['People referred for respiratory physiotherapy', 'People discussing activity limitations related to breathing', 'People seeking guidance alongside their medical care'],
      ARRAY['Discussion of respiratory and activity history', 'Assessment appropriate to the setting and clinician', 'Coordination and next-step discussion'],
      45,
      'Severe or sudden breathing difficulty, chest pain, blue lips, or confusion requires emergency medical care.',
      'Wind',
      FALSE
    )
)
INSERT INTO public.physioatlas_services (id, slug, data)
SELECT
  id,
  slug,
  jsonb_build_object(
    'id', id,
    'slug', slug,
    'name', name,
    'category', category,
    'shortDescription', short_description,
    'fullDescription', full_description,
    'whoMayBenefit', to_jsonb(who_may_benefit),
    'consultationInvolves', to_jsonb(consultation_involves),
    'durationMinutes', duration_minutes,
    'safetyNotice', safety_notice,
    'iconName', icon_name,
    'isPopular', is_popular,
    'imageUrl', ''
  )
FROM seed_services
WHERE NOT EXISTS (
  SELECT 1
  FROM public.physioatlas_services AS existing
  WHERE lower(btrim(COALESCE(existing.data->>'name', ''))) = lower(seed_services.name)
     OR existing.slug = seed_services.slug
)
ON CONFLICT (slug) DO NOTHING;
