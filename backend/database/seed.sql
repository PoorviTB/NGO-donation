USE ngo_donation_db;

INSERT INTO ngo_info (
  name, tagline, registration_number, tax_exemption_code,
  mission, vision, email, phone, address,
  program_allocation_pct, operations_pct, fundraising_pct
) VALUES (
  'Verdant Hope Foundation',
  'Transparent community infrastructure for clean water, rural education, and primary care.',
  'NGO-REG-2019-88412',
  '501(c)(3) / 80G-CERT-9042',
  'Verdant Hope partners directly with local engineering teams, educators, and health clinics to deliver measurable, community-owned infrastructure with full public ledger transparency.',
  'A resilient future where every rural community controls safe drinking water, modern classrooms, and accessible primary healthcare.',
  'grants@verdanthope.org',
  '+1 (415) 555-0194',
  '620 Montgomery Street, Floor 9, San Francisco, CA 94111',
  86, 9, 5
);

INSERT INTO campaigns (
  id, title, slug, category, location, summary, description,
  goal_amount, raised_amount, donor_count, status, image_url, end_date
) VALUES
(
  'cmp_clean_water',
  'Solar-Powered Clean Water Wells',
  'solar-clean-water-wells',
  'Clean Water',
  'Northern Rift Valley & Rural Districts',
  'Installing deep-bore solar pumping stations and community tap stands for 14 underserved villages.',
  'Safe drinking water transforms every indicator of community health and school attendance. Each solar-powered filtration hub delivers 18,000 liters of tested clean water daily.',
  120000.00, 92450.00, 318, 'Active', '/src/assets/images/campaign_clean_water_1797005392316.jpg', '2027-06-30'
),
(
  'cmp_rural_edu',
  'Digital STEM & Community Classrooms',
  'digital-stem-classrooms',
  'Education',
  'Eastern Highlands & Coastal Schools',
  'Equipping rural primary schools with solar charging kits, offline science libraries, and teacher training.',
  'This program funds rugged solar-charged learning tablets, local-language STEM workbooks, and year-round pedagogical mentorship for rural educators.',
  85000.00, 64800.00, 214, 'Active', '/src/assets/images/campaign_rural_education_1797005392945.jpg', '2027-05-15'
),
(
  'cmp_mobile_clinic',
  'Mobile Maternal & Pediatric Clinics',
  'mobile-maternal-clinics',
  'Healthcare',
  'Remote Agricultural Belt',
  'Deploying solar-refrigerated outreach vans for prenatal care, vaccinations, and pediatric checkups.',
  'Our mobile health units visit 26 remote settlements on a bi-weekly schedule, staffed by licensed nurse-midwives and stocked with essential diagnostics.',
  150000.00, 118300.00, 409, 'Active', '/src/assets/images/campaign_mobile_clinic_1797005393805.jpg', '2027-08-31'
),
(
  'cmp_reforest',
  'Terraced Watershed Reforestation',
  'terraced-watershed-reforestation',
  'Environment',
  'Highland Basin & Buffer Zones',
  'Planting 250,000 native drought-resilient saplings with local farming cooperatives to restore topsoil.',
  'Participating farming families receive nursery stipends and agroforestry training to intercrop nitrogen-fixing trees alongside food crops.',
  75000.00, 58900.00, 196, 'Active', '/src/assets/images/campaign_reforestation_1797005392873.jpg', '2027-04-22'
);
