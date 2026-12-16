import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { FaGithub } from 'react-icons/fa6';
import { projects } from '../data/portfolioData';
import { SectionHeader, fadeUp } from './AnimationUtils';

export default function Projects() {
  return (
    <section id="projects" className="section">
      <div className="container">
        <SectionHeader
          badge="My Work"
          title="Projects"
          subtitle="End-to-end full-stack applications built with production-grade architecture."
          center
        />

        <div className="projects-grid">
          {projects.map((project, i) => (
            <motion.div
              key={project.id}
              className="card"
              style={{ overflow: 'hidden', padding: 0, display: 'flex', flexDirection: 'column' }}
              variants={fadeUp}
              custom={i * 0.15}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
              whileHover={{ y: -8, transition: { duration: 0.25 } }}
            >
              {/* Banner */}
              <div style={{
                minHeight: 140,
                padding: '20px 24px',
                background: 'linear-gradient(135deg, #0A192F 0%, #1e3a5f 50%, #0A192F 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative', overflow: 'hidden',
              }}>
                {/* Grid overlay */}
                <div style={{
                  position: 'absolute', inset: 0,
                  backgroundImage: 'linear-gradient(rgba(37,99,235,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.06) 1px, transparent 1px)',
                  backgroundSize: '32px 32px',
                }} />
                
                {project.featured && (
                  <span style={{
                    position: 'absolute', top: 12, right: 12,
                    background: 'rgba(37,99,235,0.2)',
                    border: '1px solid rgba(37,99,235,0.4)',
                    color: '#60a5fa',
                    fontSize: '0.7rem', fontWeight: 700,
                    padding: '3px 10px', borderRadius: 100,
                  }}>
                    Featured
                  </span>
                )}

                <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                  <p style={{ color: '#60a5fa', fontSize: '1.8rem', fontWeight: 900, letterSpacing: '-1px' }}>
                    {project.title}
                  </p>
                  <p style={{ color: '#A7B2C5', fontSize: '0.75rem', marginTop: 4 }}>{project.subtitle}</p>
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: '24px 24px 20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                <p style={{ color: '#A7B2C5', fontSize: '0.875rem', lineHeight: 1.65, marginBottom: 18 }}>
                  {project.description}
                </p>

                {/* Tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 24 }}>
                  {project.tags.slice(0, 6).map(tag => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                  {project.tags.length > 6 && (
                    <span className="tag" style={{ background: 'rgba(37, 99, 235, 0.12)', color: '#60a5fa', border: '1px solid rgba(96, 165, 250, 0.20)' }}>
                      +{project.tags.length - 6}
                    </span>
                  )}
                </div>

                {/* Buttons */}
                <div className="project-card-actions">
                  <Link
                    to={`/projects/${project.id}`}
                    className="btn-primary project-details-btn"
                  >
                    <span>View Details</span>
                    <ChevronRight size={16} />
                  </Link>
                  {project.github ? (
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline project-github-btn"
                      title={`View ${project.title} on GitHub`}
                      aria-label={`View ${project.title} on GitHub`}
                    >
                      <FaGithub size={18} />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="btn-outline project-github-btn project-github-btn-disabled"
                      title={`${project.title} GitHub repository link not added yet`}
                      aria-label={`${project.title} GitHub repository link not configured`}
                    >
                      <FaGithub size={18} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <style>{`
        .projects-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 28px;
          width: 100%;
          align-items: stretch;
        }

        .project-card-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: auto;
        }

        .project-details-btn {
          flex: 1;
          height: 44px;
          padding: 0 20px;
          justify-content: center;
          min-width: 0;
          white-space: nowrap;
        }

        .project-github-btn {
          width: 44px;
          height: 44px;
          padding: 0;
          flex-shrink: 0;
          justify-content: center;
          align-items: center;
        }

        .project-github-btn-disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .project-github-btn-disabled:hover {
          transform: none;
          border-color: var(--color-border);
          color: var(--color-text);
          background: rgba(13, 19, 32, 0.7);
        }

        @media (max-width: 820px) {
          .projects-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: 22px;
            max-width: 600px;
            margin-inline: auto;
          }
        }
      `}</style>
    </section>
  );
}
