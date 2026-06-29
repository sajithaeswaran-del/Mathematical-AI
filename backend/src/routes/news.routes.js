const express = require('express');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

// Static curated news feed — in production, integrate a real news API
// e.g. NewsAPI.org with query "mathematics OR STEM education"
const NEWS = [
  { id:1, tag:'Research', title:'AI Solves Olympiad-Level Math Problems at Human Expert Level', summary:'Google DeepMind\'s AlphaGeometry achieves gold-medal performance on IMO geometry problems, marking a major milestone in mathematical AI reasoning.', date:'Jun 2025', url:'#' },
  { id:2, tag:'Education', title:'India Deploys AI Math Tutors in 5,000 Rural Schools', summary:'The Ministry of Education launches a nationwide pilot using AI-powered mathematics tutoring systems to bridge the urban-rural learning gap.', date:'May 2025', url:'#' },
  { id:3, tag:'Tools', title:'Manim 3.0 Brings Math Animation to the Browser via WebAssembly', summary:'The 3Blue1Brown animation library now runs client-side, enabling real-time math animations without a Python server.', date:'Apr 2025', url:'#' },
  { id:4, tag:'Research', title:"New Proof Attempt at P vs NP Under Expert Review", summary:'A 500-page manuscript claiming to resolve the most famous open problem in theoretical computer science is under peer review.', date:'Mar 2025', url:'#' },
  { id:5, tag:'Tools', title:'KaTeX 1.0 Releases: Sub-Millisecond LaTeX Rendering in Browsers', summary:'After years of development by Khan Academy, KaTeX announces its 1.0 release with complete LaTeX coverage and blazing-fast performance.', date:'Feb 2025', url:'#' },
  { id:6, tag:'Education', title:'Cambridge Launches Free Linear Algebra MOOC with AI Grading', summary:'The University of Cambridge releases a free online linear algebra course that uses AI to provide detailed feedback on proof-writing.', date:'Jan 2025', url:'#' },
];

// GET /api/news
router.get('/', authenticate, (req, res) => {
  const { tag, q } = req.query;
  let feed = NEWS;
  if (tag) feed = feed.filter(n => n.tag.toLowerCase() === tag.toLowerCase());
  if (q) feed = feed.filter(n => n.title.toLowerCase().includes(q.toLowerCase()) || n.summary.toLowerCase().includes(q.toLowerCase()));
  res.json({ success: true, data: feed });
});

module.exports = router;
