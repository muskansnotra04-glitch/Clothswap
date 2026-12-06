function About() {
  return (
    <div className="bg-light min-vh-100">
      <div className="container py-5">

        <div className="text-center mb-5">
          <p className="text-success fw-semibold">ABOUT CLOTHSWAP</p>

          <h1 className="fw-bold">
            Give your clothes a second life.
          </h1>

          <p className="text-muted">
            ClothSwap is a clothing exchange platform where
            people can swap clothes instead of letting them
            sit unused.
          </p>
        </div>

        <div className="row g-4 align-items-center">

          <div className="col-md-6">
            <div className="card border-0 shadow-sm p-4">
              <h3 className="fw-bold mb-3">
                Why ClothSwap?
              </h3>

              <p className="text-muted">
                Many clothes stay unused in our wardrobes even
                when they are still in good condition.
              </p>

              <p className="text-muted mb-0">
                ClothSwap makes it easier to connect with other
                people, exchange clothes and keep useful
                clothing in circulation for longer.
              </p>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card border-0 shadow-sm p-4">
              <h3 className="fw-bold mb-3">
                Our Goal
              </h3>

              <p className="text-muted">
                We want to create a simple community-driven
                marketplace focused on exchanging clothes,
                discovering new styles and reducing unnecessary
                clothing waste.
              </p>

              <div className="row text-center mt-4">
                <div className="col-4">
                  <h4 className="fw-bold text-success">♻️</h4>
                  <small className="text-muted">
                    Reuse
                  </small>
                </div>

                <div className="col-4">
                  <h4 className="fw-bold text-success">🤝</h4>
                  <small className="text-muted">
                    Connect
                  </small>
                </div>

                <div className="col-4">
                  <h4 className="fw-bold text-success">👕</h4>
                  <small className="text-muted">
                    Swap
                  </small>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default About;