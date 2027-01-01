export type PlacementCTC = {
    company: string
    campus: string | null
    base: number | null
    joining_bonus: number | null
    relocation_bonus: number | null
    variable_bonus: number | null
    monetary_value_of_benefits: number | null
    description: string | null
}

export type SI_Company = {
    name: string
    eligibility: string
    cgpa_cutoff: string
    roles: string
    stipend: string
    year: string
    otherdetails: string
}

export type SI_Chronicle = {
    name: string
    cgpa: string
    text: string
}
