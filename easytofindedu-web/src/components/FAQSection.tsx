import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FAQ {
  _id?: string;
  question: string;
  answer: string;
}

interface FAQSectionProps {
  faqs: FAQ[];
  title?: string;
}

export function FAQSection({ faqs, title = 'Frequently Asked Questions' }: FAQSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  if (!faqs || faqs.length === 0) return null;

  return (
    <div className="space-y-6">
      <h2 className="font-display text-3xl text-night-800">{title}</h2>

      <div className="space-y-3">
        {faqs.map((faq, index) => (
          <motion.div
            key={faq._id || index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="border border-cream-300 bg-white overflow-hidden"
          >
            <button
              aria-expanded={openIndex===index} onClick={() => toggleFAQ(index)}
              className="w-full flex items-center justify-between p-5 text-left hover:bg-cream-50 transition-colors"
            >
              <span className="font-medium text-night-800 pr-4">{faq.question}</span>
              <span
                className={`text-2xl text-gold-600 transition-transform shrink-0 ${
                  openIndex === index ? 'rotate-45' : ''
                }`}
              >
                +
              </span>
            </button>

            <AnimatePresence>
              {openIndex === index && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 text-ink-600 border-t border-cream-200 pt-4">
                    {faq.answer}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export const DEFAULT_HOSTEL_FAQS: FAQ[]=[
 {question:'What should I confirm before booking?',answer:'Ask for the current rent, available room type and expected move-in date in writing. Confirm whether electricity, meals and laundry cost extra.'},
 {question:'Can I get my deposit back?',answer:'Refund policies vary by hostel. Ask the manager for the deposit amount, notice period, deductions and refund date.'},
 {question:'What should I check during a visit?',answer:'Inspect the room, washrooms and exits. Ask about visitors, gate timings and the route to your classes.'}
]