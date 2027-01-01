'use client';

import React from 'react';
import { Shield, Eye, Database, UserCheck, Mail, Calendar } from 'lucide-react';
import { PARTNERS_PAGE_PUBLIC } from '@/lib/feature-flags';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen py-12 bg-white dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Shield className="h-12 w-12 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Privacy Policy
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Your privacy is important to us. This policy explains how we
            collect, use, and protect your information.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Last updated: January 1, 2027
          </p>
        </div>

        {/* Content */}
        <div className="space-y-8">
          {/* Introduction */}
          <section className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <UserCheck className="h-6 w-6 mr-2 text-blue-600 dark:text-blue-400" />
              Introduction
            </h2>
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              UU AI Society (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;)
              is committed to protecting your privacy and ensuring compliance
              with the General Data Protection Regulation (GDPR) and other
              applicable privacy laws. This Privacy Policy explains how we
              collect, use, disclose, and safeguard your information when you
              visit our website or participate in our activities.
            </p>
          </section>

          {/* Information We Collect */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Database className="h-6 w-6 mr-2 text-blue-600 dark:text-blue-400" />
              Information We Collect
            </h2>
            <div className="space-y-4">
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Personal Information
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>Name and contact information (email address)</li>
                  <li>
                    University affiliation, student status and expected
                    graduation year (optional)
                  </li>
                  <li>Gender (optional)</li>
                  <li>
                    How you heard about us and, if someone referred you, their
                    name (optional)
                  </li>
                  <li>Social media profiles (optional)</li>
                  <li>
                    Professional interests and AI-related experience (optional)
                  </li>
                  <li>Event attendance and participation data</li>
                  <li>
                    Submitted applications for events and membership, including
                    answers to registration questions and uploaded documents
                    (e.g. CVs)
                  </li>
                </ul>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Technical Information
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>IP address and browser information</li>
                  <li>Website usage patterns and preferences</li>
                  <li>
                    Cookies and similar tracking technologies (you can manage
                    your preferences via our cookie consent banner)
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* How We Use Your Information */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Eye className="h-6 w-6 mr-2 text-blue-600 dark:text-blue-400" />
              How We Use Your Information
            </h2>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                We use your information for the following purposes:
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2">
                <li>
                  To communicate about events, workshops, and society activities
                </li>
                <li>To manage membership and event registrations</li>
                <li>To send newsletters and updates about AI developments</li>
                <li>To improve our website and services</li>
                <li>
                  To recognise members who refer others, on our public{' '}
                  <a
                    href="#referrals"
                    className="text-blue-600 dark:text-blue-400 underline"
                  >
                    referral leaderboard
                  </a>
                </li>
                <li>To comply with legal obligations</li>
                <li>To market our services and events to businesses</li>
              </ul>
            </div>
          </section>

          {/* Legal Basis (GDPR) */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Legal Basis for Processing (GDPR)
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Consent
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  For newsletter subscriptions, marketing communications, and
                  sharing your CV with our partners
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Legitimate Interest
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  For society operations and member engagement
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Contract
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  For administering event registrations, confirming places, and
                  tracking attendance for events you sign up to
                </p>
              </div>
            </div>
          </section>

          {/* CV sharing */}
          <section id="cv-sharing" className="scroll-mt-24">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Sharing Your CV and Account Information with Partners
            </h2>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                Members can choose to upload a CV on{' '}
                <a
                  href="/account"
                  className="text-blue-600 dark:text-blue-400 underline"
                >
                  My Account
                </a>
                . This is entirely optional and not a condition of membership.
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2">
                <li>
                  <strong>What we share:</strong> the PDF you upload, together
                  with your name, email address, programme, and expected
                  graduation year from your profile. We also store the file name
                  and when you gave consent
                </li>
                <li>
                  <strong>Who receives it:</strong> authorised board members,
                  and{' '}
                  {PARTNERS_PAGE_PUBLIC ? (
                    <>
                      the partner companies listed on our{' '}
                      <a
                        href="/partners"
                        className="text-blue-600 dark:text-blue-400 underline"
                      >
                        Partners page
                      </a>
                    </>
                  ) : (
                    'our partner companies'
                  )}
                  , for internships, thesis projects, and job opportunities.
                  Partners view CVs through a sign-in-only page, and every
                  download is logged
                </li>
                <li>
                  <strong>Legal basis:</strong> your consent (GDPR Art. 6(1)(a))
                </li>
                <li>
                  <strong>Partner contact:</strong> while your CV is shared,
                  partners may contact you about these opportunities, so
                  &quot;Allow contact from partner companies&quot; stays
                  switched on until you remove your CV, which restores the
                  choice you had before sharing it
                </li>
                <li>
                  <strong>Withdrawing consent:</strong> remove your CV on My
                  Account at any time. It is deleted immediately and no longer
                  shared. A partner that has already received a copy handles it
                  under its own privacy policy; contact us at{' '}
                  <a
                    href="mailto:it@uuais.com"
                    className="text-blue-600 dark:text-blue-400 underline"
                  >
                    it@uuais.com
                  </a>{' '}
                  and we will forward your deletion request
                </li>
              </ul>
            </div>
          </section>

          {/* Referrals */}
          <section id="referrals" className="scroll-mt-24">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Referrals and the Referral Leaderboard
            </h2>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                If you answer &quot;Referral&quot; to &quot;How did you hear
                about us?&quot;, you can name the person who referred you. This
                is optional. Only enter a name if that person is happy for it to
                be shown internally.
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2">
                <li>
                  <strong>What may be shown internally:</strong> the name you
                  enter, and how many members named the same person, on our
                  referral leaderboard. We never show who named them
                </li>
                <li>
                  <strong>If someone names you:</strong> your name, as they
                  typed it, and the number of members who named you may appear
                  on the leaderboard
                </li>
                <li>
                  <strong>Legal basis:</strong> our legitimate interest in
                  recognising members who help the society grow (GDPR Art.
                  6(1)(f))
                </li>
                <li>
                  <strong>Removing a name:</strong> change or clear the name on{' '}
                  <a
                    href="/account"
                    className="text-blue-600 dark:text-blue-400 underline"
                  >
                    My Account
                  </a>{' '}
                  at any time and it stops counting. If you have been named and
                  do not want to appear, contact us at{' '}
                  <a
                    href="mailto:it@uuais.com"
                    className="text-blue-600 dark:text-blue-400 underline"
                  >
                    it@uuais.com
                  </a>{' '}
                  and we will remove it
                </li>
              </ul>
            </div>
          </section>

          {/* Your Rights */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Your Rights Under GDPR
            </h2>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                You have the following rights regarding your personal data:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1 text-sm">
                  <li>
                    <strong>Access:</strong> Request copies of your personal
                    data
                  </li>
                  <li>
                    <strong>Rectification:</strong> Correct inaccurate
                    information
                  </li>
                  <li>
                    <strong>Erasure:</strong> Delete your account and associated
                    data yourself from{' '}
                    <a
                      href="/account"
                      className="text-blue-600 dark:text-blue-400 underline"
                    >
                      My Account
                    </a>
                    , or contact us
                  </li>
                  <li>
                    <strong>Portability:</strong> Transfer your data to another
                    service
                  </li>
                </ul>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1 text-sm">
                  <li>
                    <strong>Restriction:</strong> Limit how we use your data
                  </li>
                  <li>
                    <strong>Objection:</strong> Object to certain processing
                  </li>
                  <li>
                    <strong>Withdraw consent:</strong> At any time for
                    consent-based processing
                  </li>
                  <li>
                    <strong>Complaint:</strong> Lodge a complaint with
                    supervisory authorities
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Data Retention */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Calendar className="h-6 w-6 mr-2 text-blue-600 dark:text-blue-400" />
              Data Retention
            </h2>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                We retain your personal information only as long as necessary
                for the purposes outlined in this policy:
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                {/* <li>Membership data: Duration of membership plus 2 years</li> */}
                <li>Newsletter subscriptions: Until you unsubscribe</li>
                <li>Event registration answers: 36 months after the event</li>
                <li>
                  Uploaded event documents (e.g. CVs): 60 days after the event
                </li>
                <li>
                  Event participation and attendance: 36 months after the event
                </li>
                <li>
                  Website analytics: 26 months (Vercel Analytics default);
                  first-party aggregate counters are kept without personal data
                </li>
                <li>
                  CV shared with partners: Until you remove it or delete your
                  account
                </li>
                <li>
                  Access and consent logs (who downloaded a CV, admin actions,
                  and when CV-sharing consent was given or withdrawn): 30 days
                </li>
                <li>Account profile: Until you delete your account</li>
              </ul>
            </div>
          </section>

          {/* Data Security */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Data Security
            </h2>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300">
                We implement appropriate technical and organizational measures
                to protect your personal data against unauthorized access,
                alteration, disclosure, or destruction. This includes
                encryption, secure servers, and security assessments.
              </p>
            </div>
          </section>

          {/* Third-Party Services */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Third-Party Services
            </h2>
            <div className="space-y-3">
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Hosting, Database &amp; Files
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  We use Firebase and Google Cloud (Google Ireland Limited) for
                  authentication, database, and encrypted file storage. Uploaded
                  event documents and CVs are stored with access restricted to
                  authorised administrators.
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Analytics
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  We use Vercel Analytics to understand website usage. Analytics
                  are only activated after you provide consent via our cookie
                  banner. You can change your preference at any time.
                </p>
                <p className="text-gray-700 dark:text-gray-300 text-sm mt-2">
                  We also collect first-party aggregate metrics — such as unique
                  reads and clicks on our events, jobs, and blog posts — to
                  understand engagement. These are anonymous counts (no personal
                  data, no user identity, no cross-site tracking) stored on the
                  basis of legitimate interest.
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Email Services
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  We use secure email services for communications, all compliant
                  with GDPR requirements.
                </p>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Malware Scanning
                </h3>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  Uploaded PDFs may be scanned by a third-party malware scanning
                  service before being stored. The file is transmitted solely
                  for scanning and is not retained by the scanner beyond the
                  check.
                </p>
              </div>
            </div>
          </section>

          {/* UUAIS Learning System */}
          <section id="learning-system" className="scroll-mt-24">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              UUAIS Learning System
            </h2>
            <div className="space-y-4">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                The UUAIS Learning System at{' '}
                <a
                  href="https://learn.uuais.com"
                  className="text-blue-600 dark:text-blue-400 underline"
                >
                  learn.uuais.com
                </a>{' '}
                is an AI tutor for members. This section covers what it
                processes in addition to the rest of this policy. We process
                your learning data to provide the tutor you asked for
                (contract), and usage, security and feedback records on the
                basis of legitimate interest.
              </p>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  What it processes and how long we keep it
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>
                    <strong>Account:</strong> your uuais.com account ID and
                    membership status, checked when you sign in. Kept until you
                    delete your account.
                  </li>
                  <li>
                    <strong>Learning sessions:</strong> messages, lesson plans
                    and the readable text of files you upload. Deleted 30 days
                    after the last message or upload unless you pin the session;
                    opening a session doesn&apos;t reset the timer.
                  </li>
                  <li>
                    <strong>Knowledge map, settings and chosen courses:</strong>{' '}
                    kept while your account exists.
                  </li>
                  <li>
                    <strong>Course materials</strong> (old exams, notes and
                    other files you add to a course): the readable text, and
                    pictures of scanned pages and figures. Encrypted with your
                    key and visible only to you. Deleted when you haven&apos;t
                    studied the course for 6 months, when you remove the file or
                    the course, or with your account. Text the tutor already
                    opened in a session stays there until that session is
                    deleted.
                  </li>
                  <li>
                    <strong>Uploaded files:</strong> the original file is
                    deleted as soon as it has been read.
                  </li>
                  <li>
                    <strong>Your own OpenRouter key</strong> (optional): kept,
                    encrypted, until you disconnect it.
                  </li>
                  <li>
                    <strong>Usage records</strong> (pseudonymous IDs, token
                    counts, cost, timings, safety-category counts): 30 days in
                    detail, 13 months as daily totals. They also include your
                    thumbs and reason buttons, counts of question types, quiz
                    outcomes and side questions, and which tutor setup each
                    session was given. Server logs contain no messages and are
                    kept for 30 days.
                  </li>
                  <li>
                    <strong>Security audit records:</strong> 395 days.
                  </li>
                  <li>
                    <strong>Lesson ratings:</strong> every few questions we ask
                    how the lesson is going. We keep your answer, your optional
                    comment and the AI model used for 180 days. The last
                    question, your answer and the tutor&apos;s reply are
                    included only if you tick the box. These are stored outside
                    your encrypted sessions, so UUAIS admins can read them,
                    without your name. Deleting your account deletes them.
                  </li>
                  <li>
                    <strong>Feedback you send</strong> (and an optional reply
                    address): emailed to it@uuais.com and kept for 180 days.
                  </li>
                  <li>
                    <strong>Encrypted backups:</strong> up to about five weeks,
                    plus encrypted snapshots taken before each of the last seven
                    service updates.
                  </li>
                </ul>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Encryption and who can see your data
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>
                    Your learning data is stored encrypted under a key only you
                    hold, unlocked by your recovery code, a key saved in your
                    browser, or a passkey. If you lose all of them, nobody can
                    recover your data, including UUAIS.
                  </li>
                  <li>
                    While you use the service, our servers keep your key in
                    memory to run the tutor and drop it 15 minutes after your
                    last request, or when you lock or sign out. During that
                    time, someone with administrator access to the server could
                    technically read your data.
                  </li>
                  <li>
                    UUAIS admins see usage totals, audit records, lesson ratings
                    and feedback you send. Lesson ratings show the month, never
                    your name. The admin tools don&apos;t show conversations,
                    apart from excerpts you choose to include.
                  </li>
                  <li>
                    Superadmins can see your name, email, AI usage and cost, and
                    which AI models you used over the last 30 days. We use this
                    to manage costs, prevent misuse and help you. They can also
                    reset your allowance or choose your tutor model. They
                    can&apos;t see your conversations this way.
                  </li>
                </ul>
              </div>
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Who receives data
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>
                    <strong>
                      OpenRouter and the AI provider serving the model
                    </strong>{' '}
                    receive your messages and lesson context to generate
                    answers. We only use providers with zero data retention:
                    they don&apos;t store or train on your data. Most are in the
                    USA, under the EU–US Data Privacy Framework or standard
                    contractual clauses. Some of the tutor setups we compare can
                    also use providers in the UK, Canada or Israel, which the EU
                    recognises as giving adequate protection. An automated
                    safety check reads your messages on a zero-retention model
                    and keeps only category counts.
                  </li>
                  <li>
                    <strong>Cloudflare</strong> provides DNS, encryption in
                    transit and the connection to our server, so traffic passes
                    through its network.
                  </li>
                  <li>
                    <strong>Google Firebase</strong> handles sign-in, as for the
                    rest of uuais.com.
                  </li>
                  <li>
                    We analyse how the Learning System is used from our own
                    usage records, described above. It has no ads, third-party
                    analytics or trackers, and we never sell data.
                  </li>
                </ul>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                  Your choices
                </h3>
                <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-1">
                  <li>
                    Download all your learning data from Settings → Account
                    while it is unlocked.
                  </li>
                  <li>
                    Delete single sessions, or your whole learning account from
                    the account settings at learn.uuais.com. Deleting your
                    uuais.com account also deletes your learning account.
                  </li>
                  <li>
                    The rights listed under &quot;Your Rights Under GDPR&quot;
                    apply. Questions: it@uuais.com.
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Contact Information */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <Mail className="h-6 w-6 mr-2 text-blue-600 dark:text-blue-400" />
              Contact Us
            </h2>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                If you have questions about this Privacy Policy or wish to
                exercise your rights, please contact us:
              </p>
              <div className="space-y-2 text-gray-700 dark:text-gray-300">
                <p>
                  <strong>Email:</strong>{' '}
                  <a
                    href="mailto:it@uuais.com"
                    className="text-blue-600 dark:text-blue-400"
                  >
                    it@uuais.com
                  </a>
                </p>
                <p>
                  <strong>General Contact:</strong>{' '}
                  <a
                    href="mailto:contact@uuais.com"
                    className="text-blue-600 dark:text-blue-400"
                  >
                    contact@uuais.com
                  </a>
                </p>
                <p>
                  <strong>Organization Number:</strong> 802551-8930
                </p>
                <p>
                  <strong>Response Time:</strong> We will respond to your
                  request within 30 days as required by GDPR
                </p>
              </div>
            </div>
          </section>

          {/* Updates */}
          <section>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Policy Updates
            </h2>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
              <p className="text-gray-700 dark:text-gray-300">
                We may update this Privacy Policy from time to time. We will
                notify you of any material changes by posting the new policy on
                our website and updating the &quot;Last updated&quot; date. Your
                continued use of our services after such modifications
                constitutes acceptance of the updated policy.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
