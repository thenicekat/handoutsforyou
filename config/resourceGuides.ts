interface Resource {
    guide: string
    endpoint?: string
    metaKey?: string
}

export const resources: Record<string, Resource> = {
    '/zob/ctcs': {
        guide: 'Cost to company (CTC) adds annual base pay, joining bonus, relocation bonus, variable bonus and the monetary value of other benefits. We exclude employee stock options (ESOPs) so offers use the same calculation. Students report individual offers, so these figures cannot establish a batch median.',
    },
    '/zob/sicompanies': {
        metaKey: 'si',
        guide: 'Choose a recruitment year and search by role as well as company. Check branch eligibility before comparing CGPA cutoffs. A company can set different requirements for different roles in the same season.',
    },
    '/zob/resources': {
        endpoint: '/api/library/placements',
        guide: 'Pick the campus and recruitment season closest to yours. For each role, list the screening steps, topics tested and interview rounds. Compare several accounts to separate recurring topics from questions a single interviewer asked.',
    },
    '/ps/cutoffs/ps1': {
        guide: 'Choose a batch and search for a station. Start with the full CGPA range, then narrow it to see which allotments were reported near your score. A minimum from a filtered list can hide lower scores.',
    },
    '/ps/cutoffs/ps2': {
        guide: 'Pick a semester and search for a station. Check whether the entry came from an interaction or an allotment round before using its CGPA as a reference. Requirements and openings can change between semesters.',
    },
    '/ps/reviews/ps1': {
        guide: 'Check the batch and location, then look for concrete details about the project, mentor availability and daily schedule. For an on-site station, factor in the commute and accommodation when ranking preferences.',
    },
    '/ps/reviews/ps2': {
        guide: 'Search for the station and compare accounts from different teams. Look for the project scope, supervision, tools used and deliverables. Ask about the current role if an older review describes a different team.',
    },
    '/ps/chronicles': {
        endpoint: '/api/library/ps',
        guide: 'Start with the chronicles for your Practice School programme. Note the project responsibilities and the skills students used. Cross-check those details with recent station reviews and the current project description.',
    },
    '/courses/handouts': {
        endpoint: '/api/library/handouts',
        guide: 'Match the course code, semester and instructor in charge with your registration. Check the evaluation table for quiz weights, labs and open-book or closed-book exams before choosing past papers.',
    },
    '/courses/pyqs': {
        guide: 'Search by course code, select the course and check the semester. Match the exam type and covered units with your current handout before timing an attempt.',
    },
    '/courses/prereqs': {
        endpoint: '/api/library/prereqs',
        guide: 'PRE marks a course to complete beforehand. A corequisite can be taken alongside the target course where registration rules permit. Check whether a group requires all listed courses or just one alternative.',
    },
    '/courses/prereqs/cascade': {
        endpoint: '/api/library/prereqs',
        guide: 'Select the courses you still need to clear. Start with the first level of blocked courses and work forward through the dependency graph. Check alternative prerequisites and when each course is offered before rearranging your plan.',
    },
    '/courses/grading': {
        guide: 'Check the total marks and class average first. A score of 60 on a paper averaging 40 means something different from 60 on one averaging 65. Compare the grading breakdown for the same instructor and evaluation pattern where possible.',
    },
    '/courses/reviews': {
        guide: 'Read several reviews for the same course and instructor. Look for weekly lab hours, project deadlines and prior knowledge that students found useful. Check the latest handout for changes to evaluation weights.',
    },
    '/courses/resources': {
        guide: 'Use the course code to find material, then match the topics to your handout. Work through an example from the notes before trying a related question from a previous exam without the solution.',
    },
    '/higherstudies/resources': {
        metaKey: 'higherstudies',
        guide: 'Separate research-focused programmes from professional degrees when making a shortlist. Track each application deadline, required tests, references and funding deadline. Check current requirements on each university’s admissions page.',
    },
}
