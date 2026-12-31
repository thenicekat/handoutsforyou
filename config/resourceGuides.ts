interface Resource {
    guide: [string, string][]
    related: string[]
    endpoint?: string
}

// Only the guides are public. Data for the tools is loaded after a BITS sign-in.
export const resources: Record<string, Resource> = {
    '/zob/ctcs': {
        guide: [
            [
                'How does h4u calculate CTC?',
                'Cost to company (CTC) adds annual base pay, joining bonus, relocation bonus, variable bonus and the monetary value of other benefits. We exclude employee stock options (ESOPs) so offers use the same calculation.',
            ],
            [
                'Which number should I compare?',
                'Start with base pay. A ₹15 lakh base with a ₹3 lakh joining bonus and an ₹18 lakh base can both show ₹18 lakh in the first year. The joining bonus usually pays once. Check the offer letter for payout conditions and how much of the variable bonus is guaranteed.',
            ],
            [
                'What do the reports cover?',
                'Select a placement year, then search for a company and check the campus on each row. Students contribute individual offers, so the table cannot tell you the batch median or how many students were placed.',
            ],
        ],
        related: ['/zob/resources', '/zob/sicompanies', '/ps/cutoffs/ps2'],
    },
    '/zob/sicompanies': {
        guide: [
            [
                'How to shortlist companies',
                'Choose a recruitment year and search by role as well as company. Check branch eligibility before comparing CGPA cutoffs. A company can set different requirements for different roles in the same season.',
            ],
            [
                'Comparing stipends',
                'Check the payment period, location and housing terms in the listing before comparing offers. A monthly internship stipend and a full-time annual CTC cover different periods and benefits.',
            ],
        ],
        related: ['/zob/resources', '/zob/ctcs'],
    },
    '/zob/resources': {
        guide: [
            [
                'Using the interview chronicles',
                'Pick the campus and recruitment season closest to yours. For each role, list the screening steps, topics tested and interview rounds. Compare several accounts to separate recurring topics from questions a single interviewer asked.',
            ],
            [
                'Planning practice',
                'Turn the recurring topics into a revision list. Try a timed assessment before reading a solution, then practise explaining your approach and its trade-offs out loud.',
            ],
        ],
        related: ['/zob/ctcs', '/zob/sicompanies', '/courses/resources'],
        endpoint: '/api/library/placements',
    },
    '/ps/cutoffs/ps1': {
        guide: [
            [
                'Reading a PS1 cutoff',
                'Choose a batch and search for a station. Start with the full CGPA range, then narrow it to see which allotments were reported near your score. A minimum from a filtered list can hide lower scores.',
            ],
            [
                'Comparing allotment rounds',
                'Compare the same round across batches. A later vacancy can change the last reported CGPA, and missing submissions can leave gaps. Confirm current openings in the official station list.',
            ],
        ],
        related: ['/ps/reviews/ps1', '/ps/chronicles', '/ps/cutoffs/ps2'],
    },
    '/ps/cutoffs/ps2': {
        guide: [
            [
                'How to read PS2 allotments',
                'Pick a semester and search for a station. Check whether the entry came from an interaction or an allotment round before using its CGPA as a reference. Requirements and openings can change between semesters.',
            ],
            [
                'Comparing offshoot scores',
                'Check the offshoot type and total alongside the score. A score out of 30 and the same score out of 50 describe different results. Student submissions give a partial picture of past allotments.',
            ],
        ],
        related: ['/ps/reviews/ps2', '/ps/chronicles', '/zob/ctcs'],
    },
    '/ps/reviews/ps1': {
        guide: [
            [
                'What to look for in a PS1 review',
                'Check the batch and location, then look for concrete details about the project, mentor availability and daily schedule. For an on-site station, factor in the commute and accommodation when ranking preferences.',
            ],
        ],
        related: ['/ps/cutoffs/ps1', '/ps/chronicles', '/ps'],
    },
    '/ps/reviews/ps2': {
        guide: [
            [
                'Comparing roles at one station',
                'Search for the station and compare accounts from different teams. Look for the project scope, supervision, tools used and deliverables. Ask about the current role if an older review describes a different team.',
            ],
        ],
        related: ['/ps/cutoffs/ps2', '/ps/chronicles', '/ps'],
    },
    '/ps/chronicles': {
        guide: [
            [
                'Choosing a station',
                'Start with the chronicles for your Practice School programme. Note the project responsibilities and the skills students used. Cross-check those details with recent station reviews and the current project description.',
            ],
        ],
        related: ['/ps/reviews/ps1', '/ps/reviews/ps2', '/ps'],
        endpoint: '/api/library/ps',
    },
    '/courses/handouts': {
        guide: [
            [
                'Which handout should I use?',
                'Match the course code, semester and instructor in charge with your registration. Check the evaluation table for quiz weights, labs and open-book or closed-book exams before choosing past papers.',
            ],
            [
                'Using an older handout',
                'Compare the topic schedule and textbook chapters against the current outline. Use past handouts for planning and confirm deadlines and grading rules with the current instructor.',
            ],
        ],
        related: ['/courses/pyqs', '/courses/resources', '/courses/grading'],
        endpoint: '/api/library/handouts',
    },
    '/courses/pyqs': {
        guide: [
            [
                'Choosing a past paper',
                'Search by course code, select the course and check the semester. Match the exam type and covered units with your current handout before timing an attempt.',
            ],
            [
                'Reviewing an attempt',
                'Group missed questions by topic and revisit those sections in your course notes. Save one recent paper for a timed run under the same book and calculator rules as your exam.',
            ],
        ],
        related: [
            '/courses/handouts',
            '/courses/resources',
            '/courses/grading',
        ],
    },
    '/courses/prereqs': {
        endpoint: '/api/library/prereqs',
        guide: [
            [
                'Reading course requirements',
                'PRE marks a course to complete beforehand. A corequisite can be taken alongside the target course where registration rules permit. Check whether a group requires all listed courses or just one alternative.',
            ],
        ],
        related: ['/courses/prereqs/cascade', '/minors', '/courses/handouts'],
    },
    '/courses/prereqs/cascade': {
        endpoint: '/api/library/prereqs',
        guide: [
            [
                'Planning around a pending course',
                'Select the courses you still need to clear. Start with the first level of blocked courses and work forward through the dependency graph. Check alternative prerequisites and when each course is offered before rearranging your plan.',
            ],
        ],
        related: ['/courses/prereqs', '/minors'],
    },
    '/courses/grading': {
        guide: [
            [
                'Comparing marks across semesters',
                'Check the total marks and class average first. A score of 60 on a paper averaging 40 means something different from 60 on one averaging 65. Compare the grading breakdown for the same instructor and evaluation pattern where possible.',
            ],
        ],
        related: ['/courses/reviews', '/courses/handouts', '/courses/pyqs'],
    },
    '/courses/reviews': {
        guide: [
            [
                'Choosing an elective',
                'Read several reviews for the same course and instructor. Look for weekly lab hours, project deadlines and prior knowledge that students found useful. Check the latest handout for changes to evaluation weights.',
            ],
        ],
        related: ['/courses/grading', '/courses/handouts', '/courses/prereqs'],
    },
    '/courses/resources': {
        guide: [
            [
                'Building a revision set',
                'Use the course code to find material, then match the topics to your handout. Work through an example from the notes before trying a related question from a previous exam without the solution.',
            ],
        ],
        related: ['/courses/pyqs', '/courses/handouts', '/courses/reviews'],
    },
    '/higherstudies/resources': {
        guide: [
            [
                'Planning applications',
                'Separate research-focused programmes from professional degrees when making a shortlist. Track each application deadline, required tests, references and funding deadline. Check current requirements on each university’s admissions page.',
            ],
        ],
        related: ['/bitsofa', '/courses/grading', '/minors'],
    },
}
