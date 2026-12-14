/** Copied word for word from the Education section of the resume; keep the two in sync. */
export type Education = {
  school: string;
  location: string;
  degree: string;
  gpa: string;
  graduation: string;
  coursework: string[];
};

export const education: Education = {
  school: 'University of Texas at Arlington',
  location: 'Arlington, TX',
  degree: 'Bachelor of Science in Computer Science',
  gpa: '3.8',
  graduation: 'May 2027',
  coursework: [
    'Data Structures and Algorithms',
    'Object-Oriented Programming',
    'Software Engineering',
    'Software Testing and Maintenance',
    'Database Programming',
    'Operating Systems',
    'Computer Networks',
  ],
};
