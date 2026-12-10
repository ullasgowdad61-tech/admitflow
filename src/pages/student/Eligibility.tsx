import { motion } from 'framer-motion'
import { PageHeader } from '../../components/ui'
import EligibilityChecker from '../../components/EligibilityChecker'

export default function StudentEligibility() {
  return (
    <div className="space-y-8 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <PageHeader
          title="Eligibility checker"
          subtitle="Check whether you meet the published criteria for a programme before you start an application — the same checker as the public eligibility page, with your next step being an application."
        />
      </motion.div>

      <EligibilityChecker context="student" />
    </div>
  )
}
