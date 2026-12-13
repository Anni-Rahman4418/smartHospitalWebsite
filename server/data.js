/* ===================================================
   data.js – the data the app starts with.

   Hospitals and doctors: names, specialties, hospitals and addresses are taken
   from each hospital's public website (checked December 2026). Degrees are shown
   only where the website lists them. Chamber times are real only where
   timeSource is "hospital"; all other times are simulated for this demo.
   Fees are not shown because the websites do not list them.

   Patients and bookings are always made up (never real patient data).
   Map positions are approximate.
   =================================================== */
const SAMPLE_DATA = {
  hospitals: [
    { id: 'h1', name: 'Aalok Healthcare Ltd.', short: 'Aalok', area: 'Mirpur-10',
      address: 'House 1 & 3, Road 2, Block B, Mirpur-10, Dhaka-1216', phone: '10672',
      website: 'https://www.aalokhealthcare.com/', lat: 23.8069, lng: 90.3687 },
    { id: 'h2', name: 'The Ibn Sina Trust (Dhanmondi)', short: 'Ibn Sina', area: 'Dhanmondi',
      address: 'House 48, Road 9/A, Dhanmondi, Dhaka-1209', phone: '10615',
      website: 'https://www.ibnsinatrust.com/', lat: 23.7448, lng: 90.3718 },
    { id: 'h3', name: 'Lubana General Hospital & Cardiac Center', short: 'Lubana', area: 'Uttara',
      address: '9 Garib-E-Newaz Avenue, Sector-13, Uttara, Dhaka-1230', phone: '09613774488',
      website: 'https://lubanahospital.com/', lat: 23.8700, lng: 90.3880 },
    { id: 'h4', name: 'Labaid Specialized Hospital', short: 'Labaid', area: 'Dhanmondi',
      address: 'House 1, Road 4, Dhanmondi, Dhaka-1205', phone: '10606',
      website: 'https://labaid.com.bd/', lat: 23.7395, lng: 90.3835 },
    { id: 'h5', name: 'Labaid Cardiac Hospital', short: 'Labaid Cardiac', area: 'Dhanmondi',
      address: 'Dhanmondi, Dhaka', phone: '10606',
      website: 'https://labaid.com.bd/', lat: 23.7420, lng: 90.3800 },
    { id: 'h6', name: 'Bangladesh Specialized Hospital PLC', short: 'BSH', area: 'Shyamoli',
      address: '21 Shyamoli, Mirpur Road, Dhaka-1207', phone: '10633',
      website: 'https://bdspecializedhospital.com/', lat: 23.7745, lng: 90.3655 },
    { id: 'h7', name: 'Bangladesh Medical University (BMU)', short: 'BMU', area: 'Shahbag',
      address: 'Shahbag, Dhaka-1000', phone: '+88-02-55165708',
      website: 'https://www.bmu.ac.bd/', lat: 23.7385, lng: 90.3950 },
    { id: 'h8', name: 'Central Hospital Limited', short: 'Central', area: 'Dhanmondi',
      address: 'House 2, Road 5, Dhanmondi, Dhaka-1205', phone: '10627',
      website: 'https://centralhospitalltdbd.com/', lat: 23.7410, lng: 90.3860 }
  ],

  /* days: 0 = Sunday … 6 = Saturday.
     start, count and step: the first slot, how many slots, minutes between slots.
     timeSource "hospital" = the chamber time listed on the hospital's website;
     "simulated" = made up for this demo. */
  doctors: [
    // ----- Aalok Healthcare, Mirpur-10 (chamber times from the website) -----
    { id: 'd1',  name: 'Prof. Dr. A K M Musa',                    specialty: 'Medicine',                 degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 5, 6],    start: '17:30', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd2',  name: 'Prof. Dr. A K M Fazlul Haque',             specialty: 'Medicine',                 degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 6],    start: '17:00', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd3',  name: 'Prof. Dr. Mahmud Rahim',                   specialty: 'Chest & Asthma',           degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 6],    start: '18:00', count: 9,  step: 20, timeSource: 'hospital' },
    { id: 'd4',  name: 'Prof. Brig. Gen. Dr. Maqsudur Rasul',      specialty: 'Kidney (Nephrology)',      degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 6],    start: '18:30', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd5',  name: 'Prof. Dr. Md. Nazmul Hoque',               specialty: 'Gastroenterology & Liver', degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 6],    start: '19:00', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd6',  name: 'Prof. Dr. Md. Abdul Wahab',                specialty: 'Dermatology',              degree: '', hospitalId: 'h1', days: [6, 1, 3],             start: '15:00', count: 7,  step: 20, timeSource: 'hospital' },
    { id: 'd7',  name: 'Prof. Dr. Mahmudul Islam',                 specialty: 'Neurology',                degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 6],    start: '18:00', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd8',  name: 'Prof. Col. (Dr.) Ashfaque Ahemmed Khan',   specialty: 'Pediatrics',               degree: '', hospitalId: 'h1', days: [0, 1, 2, 3, 4, 5, 6], start: '18:00', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd9',  name: 'Prof. (Ret.) Brig. Gen. Dr. Ranjit Kumar Mistry', specialty: 'ENT',               degree: '', hospitalId: 'h1', days: [0, 2, 3, 4, 6],       start: '17:00', count: 10, step: 20, timeSource: 'hospital' },
    { id: 'd10', name: 'Lt. Col. Prof. Dr. Moniruzzaman',          specialty: 'Dental',                   degree: '', hospitalId: 'h1', days: [6, 1, 3],             start: '16:00', count: 8,  step: 20, timeSource: 'simulated' },

    // ----- The Ibn Sina Trust, Dhanmondi -----
    { id: 'd11', name: 'Prof. Dr. Khaleda Akhter',                 specialty: 'Gynecology & Obstetrics',  degree: '', hospitalId: 'h2', days: [6, 1, 3],             start: '16:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd12', name: 'Md. Mahtabur Rahman',                      specialty: 'Gastroenterology & Liver', degree: '', hospitalId: 'h2', days: [0, 2, 4],             start: '18:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd13', name: 'Dr. Abu Bokar Shah',                       specialty: 'Dental',                   degree: '', hospitalId: 'h2', days: [6, 0, 1, 2, 3],       start: '10:00', count: 8,  step: 30, timeSource: 'simulated' },
    { id: 'd14', name: 'Professor Dr. M. Sarwar Ferdaus',          specialty: 'Pediatrics',               degree: '', hospitalId: 'h2', days: [6, 1, 3],             start: '17:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd15', name: 'Dr. Md Abdul Muqueet',                     specialty: 'Medicine',                 degree: '', hospitalId: 'h2', days: [6, 0, 1, 2, 3, 4],    start: '18:30', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd16', name: 'Prof. Brig. Gen. Dr. Abdul Quddus Bhuiyan', specialty: 'Kidney (Nephrology)',     degree: '', hospitalId: 'h2', days: [0, 2],                start: '17:00', count: 6,  step: 30, timeSource: 'simulated' },

    // ----- Labaid Specialized Hospital, Dhanmondi -----
    { id: 'd17', name: 'Prof. Dr. Abduz Zaher',                    specialty: 'Cardiology',               degree: '', hospitalId: 'h4', days: [6, 1, 3],             start: '18:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd18', name: 'Prof. Dr. Samiran Kumar Saha',             specialty: 'Medicine',                 degree: '', hospitalId: 'h4', days: [0, 2, 4],             start: '17:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd19', name: 'Prof. Dr. Ali Hossain',                    specialty: 'Chest & Asthma',           degree: '', hospitalId: 'h4', days: [6, 2, 4],             start: '19:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd20', name: 'Prof. Dr. Salimur Rahman',                 specialty: 'Gastroenterology & Liver', degree: '', hospitalId: 'h4', days: [0, 3],                start: '18:00', count: 6,  step: 30, timeSource: 'simulated' },
    { id: 'd21', name: 'Prof. Dr. Md. Abdul Mannan',               specialty: 'Pediatrics',               degree: '', hospitalId: 'h4', days: [6, 0, 2, 4],          start: '16:30', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd22', name: 'Prof. (Dr.) Mariam Faruqui (Shati)',       specialty: 'Gynecology & Obstetrics',  degree: '', hospitalId: 'h4', days: [0, 2, 4],             start: '15:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd23', name: 'Prof. Dr. Sirajul Haque',                  specialty: 'Neurology',                degree: '', hospitalId: 'h4', days: [6, 1, 3],             start: '17:30', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd24', name: 'Prof. Dr. Md. Jahangir Kabir',             specialty: 'Urology',                  degree: '', hospitalId: 'h4', days: [6, 0, 3],             start: '19:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd25', name: 'Dr. A.F.M. Kamal Uddin',                   specialty: 'Cancer (Oncology)',        degree: '', hospitalId: 'h4', days: [1, 4],                start: '17:00', count: 6,  step: 30, timeSource: 'simulated' },

    // ----- Labaid Cardiac Hospital, Dhanmondi -----
    { id: 'd26', name: 'Prof. Dr. Baren Chakraborty',              specialty: 'Cardiology',               degree: '', hospitalId: 'h5', days: [0, 2, 4],             start: '18:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd27', name: 'Dr. A P M Sohrabuzzaman',                  specialty: 'Cardiology',               degree: '', hospitalId: 'h5', days: [6, 1, 3],             start: '16:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd28', name: 'Prof. Dr. M. Amjad Hossain',               specialty: 'Orthopedics',              degree: '', hospitalId: 'h5', days: [6, 0, 2, 4],          start: '18:30', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd29', name: 'Prof. Dr. Muhammad Rafiqul Alam',          specialty: 'Kidney (Nephrology)',      degree: '', hospitalId: 'h5', days: [1, 3],                start: '17:00', count: 6,  step: 30, timeSource: 'simulated' },

    // ----- Bangladesh Specialized Hospital, Shyamoli -----
    { id: 'd30', name: 'Prof. Dr. Mahmudul Haque',                 specialty: 'Diabetes & Hormone',       degree: '', hospitalId: 'h6', days: [6, 1, 3],             start: '17:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd31', name: 'Dr. Md. Baharul Alam',                     specialty: 'Gastroenterology & Liver', degree: '', hospitalId: 'h6', days: [0, 2, 4],             start: '18:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd32', name: 'Prof. Dr. Dewan M Hasan',                  specialty: 'ENT',                      degree: '', hospitalId: 'h6', days: [6, 0, 2],             start: '16:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd33', name: 'Prof. Dr. Narayan Chandra Kundu',          specialty: 'Neurology',                degree: '', hospitalId: 'h6', days: [1, 3],                start: '18:00', count: 6,  step: 30, timeSource: 'simulated' },
    { id: 'd34', name: 'Dr. Sayem Hossain',                        specialty: 'Urology',                  degree: '', hospitalId: 'h6', days: [6, 0, 1, 2, 3, 4],    start: '19:00', count: 8,  step: 20, timeSource: 'simulated' },
    { id: 'd35', name: 'Prof. Dr. Qamruzzaman Chowdhury',          specialty: 'Cancer (Oncology)',        degree: '', hospitalId: 'h6', days: [0, 3],                start: '16:00', count: 6,  step: 30, timeSource: 'simulated' },

    // ----- Central Hospital Limited, Dhanmondi (degrees from the website) -----
    { id: 'd36', name: 'Dr. Fazle Rabbi Chowdhury',                specialty: 'Medicine',                 degree: 'FCPS (Internal Medicine), M.Sc (Infectious Diseases, UK)', hospitalId: 'h8', days: [6, 0, 1, 2, 3, 4], start: '17:00', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd37', name: 'Prof. Dr. Md. Mahbub Anowar',              specialty: 'Chest & Asthma',           degree: 'MBBS, DTCD, MD (Chest), FCCP (America), FRCP (Edin)', hospitalId: 'h8', days: [6, 1, 3], start: '18:00', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd38', name: 'Dr. Kazi Golam Kibria',                    specialty: 'Diabetes & Hormone',       degree: 'MBBS, MD (Endocrinology), FCPS (F.P), C.C.D (Diabetology)', hospitalId: 'h8', days: [0, 2, 4], start: '16:00', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd39', name: 'Dr. Md. Mahmud Hasan',                     specialty: 'Diabetes & Hormone',       degree: 'MBBS, BCS (Health), MD (Endocrinology & Metabolism)', hospitalId: 'h8', days: [6, 1, 3], start: '19:00', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd40', name: 'Prof. Dr. Md. Abu Hanif',                  specialty: 'ENT',                      degree: 'MBBS, DLO, FCPS', hospitalId: 'h8', days: [0, 2, 4], start: '17:30', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd41', name: 'Major General (Retd.) Dr. M.A. Mayed Siddique', specialty: 'Gastroenterology & Liver', degree: 'MBBS, MCPS, FCPS, FRCP (Edin), FACP (America)', hospitalId: 'h8', days: [6, 3], start: '18:00', count: 6, step: 30, timeSource: 'simulated' },
    { id: 'd42', name: 'Prof. Dr. Samina Chowdhury',               specialty: 'Gynecology & Obstetrics',  degree: 'MBBS, MCPS, FCPS, SCPS, FICS, FICMCH, DHR (UK)', hospitalId: 'h8', days: [6, 0, 2, 4], start: '16:00', count: 8, step: 20, timeSource: 'simulated' },
    { id: 'd43', name: 'Dr. Md. Abdullah AL Maruf',                specialty: 'Cancer (Oncology)',        degree: 'MBBS, BCS (Health), MD (Oncology)', hospitalId: 'h8', days: [1, 4], start: '18:00', count: 6, step: 30, timeSource: 'simulated' }
  ],

  /* Symptom checker: keyword rules (English and Bangla). It never diagnoses;
     it only suggests a type of doctor. A doctor must review these rules before any real use.
     Note: a short word like "ear" hides inside "heart" and "year", so it is written
     with spaces (" ear ") to match only the whole word. */
  rules: [
    { specialty: 'Cardiology',               words: ['chest pain', 'palpitation', 'heart', 'blood pressure', 'bp high', 'বুকে ব্যথা', 'বুক ধড়ফড়', 'হার্ট', 'প্রেশার', 'রক্তচাপ'] },
    { specialty: 'Medicine',                 words: ['fever', 'cough', 'cold', 'weakness', 'tired', 'body ache', 'জ্বর', 'কাশি', 'সর্দি', 'দুর্বল', 'গা ব্যথা'] },
    { specialty: 'Diabetes & Hormone',       words: ['diabetes', 'sugar', 'thyroid', 'hormone', 'ডায়াবেটিস', 'থাইরয়েড', 'হরমোন'] },
    { specialty: 'Chest & Asthma',           words: ['asthma', 'wheez', 'breathing problem', 'chest tight', 'হাঁপানি', 'শ্বাস'] },
    { specialty: 'Pediatrics',               words: ['child', 'baby', 'infant', 'newborn', 'daughter', 'বাচ্চা', 'শিশু', 'নবজাতক'] },
    { specialty: 'Gynecology & Obstetrics',  words: ['pregnan', 'period', 'menstrua', 'gyn', 'গর্ভ', 'মাসিক', 'পিরিয়ড'] },
    { specialty: 'Orthopedics',              words: ['bone', 'fracture', 'joint', 'back pain', 'knee', 'sprain', 'হাড়', 'জয়েন্ট', 'কোমর', 'হাঁটু', 'মচকে'] },
    { specialty: 'Dermatology',              words: ['rash', 'itch', 'skin', 'acne', 'pimple', 'eczema', 'চুলকানি', 'ত্বক', 'চামড়া', 'ব্রণ', 'ফুসকুড়ি'] },
    { specialty: 'ENT',                      words: [' ear ', ' ears ', 'earache', 'hearing', 'throat', 'nose', 'sinus', 'tonsil', 'কান', 'গলা', 'নাক', 'টনসিল'] },
    { specialty: 'Neurology',                words: ['headache', 'migraine', 'seizure', 'numb', 'dizz', 'stroke', 'মাথাব্যথা', 'মাথা ব্যথা', 'খিঁচুনি', 'মাথা ঘোরা', 'অবশ'] },
    { specialty: 'Gastroenterology & Liver', words: ['stomach', 'abdominal', 'belly', 'vomit', 'diarrh', 'acidity', 'gastric', 'constipation', 'liver', 'jaundice', 'পেট', 'বমি', 'ডায়রিয়া', 'গ্যাস', 'কোষ্ঠকাঠিন্য', 'জন্ডিস', 'লিভার'] },
    { specialty: 'Kidney (Nephrology)',      words: ['kidney', 'creatinine', 'swelling in leg', 'কিডনি'] },
    { specialty: 'Urology',                  words: ['urine', 'urinary', 'prostate', 'stone', 'প্রস্রাব', 'পাথর'] },
    { specialty: 'Dental',                   words: ['tooth', 'teeth', 'toothache', 'gum', 'dental', 'দাঁত', 'মাড়ি'] },
    { specialty: 'Cancer (Oncology)',        words: ['cancer', 'tumor', 'tumour', 'lump', 'ক্যান্সার', 'টিউমার'] }
  ],

  /* Any of these shows the emergency warning first. */
  emergency: ['chest pain', 'difficulty breathing', 'shortness of breath', "can't breathe", 'cannot breathe', 'unconscious', 'fainted', 'severe bleeding', 'heavy bleeding', 'stroke', 'seizure', 'poison', 'suicid',
              'বুকে ব্যথা', 'শ্বাসকষ্ট', 'শ্বাস নিতে কষ্ট', 'অজ্ঞান', 'রক্তপাত', 'খিঁচুনি', 'বিষ'],

  /* Areas of Dhaka a patient can choose, with an approximate centre point.
     Used to show the nearest doctors and hospitals. */
  areas: [
    { name: 'Uttara',      lat: 23.8759, lng: 90.3795 },
    { name: 'Airport',     lat: 23.8500, lng: 90.4050 },
    { name: 'Mirpur',      lat: 23.8223, lng: 90.3654 },
    { name: 'Bashundhara', lat: 23.8193, lng: 90.4350 },
    { name: 'Gulshan',     lat: 23.7925, lng: 90.4078 },
    { name: 'Banani',      lat: 23.7940, lng: 90.4043 },
    { name: 'Badda',       lat: 23.7806, lng: 90.4261 },
    { name: 'Mohakhali',   lat: 23.7778, lng: 90.4057 },
    { name: 'Shyamoli',    lat: 23.7745, lng: 90.3655 },
    { name: 'Mohammadpur', lat: 23.7662, lng: 90.3589 },
    { name: 'Farmgate',    lat: 23.7580, lng: 90.3890 },
    { name: 'Dhanmondi',   lat: 23.7461, lng: 90.3742 },
    { name: 'Shahbag',     lat: 23.7380, lng: 90.3950 },
    { name: 'Motijheel',   lat: 23.7330, lng: 90.4172 },
    { name: 'Old Dhaka',   lat: 23.7104, lng: 90.4074 }
  ],

  /* Made-up patient names for the sample bookings. */
  samplePatients: ['Rahim Uddin', 'Karima Begum', 'Sabbir Hossain', 'Moumita Das', 'Arif Chowdhury', 'Nadia Islam', 'Jamal Mia', 'Tahmina Akter',
                   'Rakib Hasan', 'Fatema Khatun', 'Shakil Ahmed', 'Rupa Saha', 'Habibur Rahman', 'Sumaiya Noor', 'Anwar Hossain', 'Priya Roy']
};

module.exports = SAMPLE_DATA;
