import './DashboardSectionPage.css';

function DashboardSectionPage({ title, description }) {
  return (
    <section className="dashboard-section-page">
      <div className="dashboard-section-header">
        <h2 className="dashboard-section-title">{title}</h2>
        <p className="dashboard-section-description">{description}</p>
      </div>

      <div className="dashboard-section-empty-card">
        <p className="dashboard-section-empty-title">Coming in the next step</p>
        <p className="dashboard-section-empty-text">
          This section will be connected in the next step.
        </p>
      </div>
    </section>
  );
}

export default DashboardSectionPage;
