function HowItWorks() {
  return (
    <div className="bg-light min-vh-100">
      <div className="container py-5">

        <div className="text-center mb-5">
          <p className="text-success fw-semibold">HOW IT WORKS</p>

          <h1 className="fw-bold">
            Swap clothes in 3 simple steps
          </h1>

          <p className="text-muted">
            Give your unused clothes a new life while finding
            something you actually love.
          </p>
        </div>

        <div className="row g-4">

          <div className="col-md-4">
            <div className="card border-0 shadow-sm h-100 p-4 text-center">
              <div className="fs-1 mb-3">👕</div>

              <h4 className="fw-bold">1. List Your Clothes</h4>

              <p className="text-muted">
                Add clothes you no longer wear with their
                size, condition, brand and location.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card border-0 shadow-sm h-100 p-4 text-center">
              <div className="fs-1 mb-3">🔍</div>

              <h4 className="fw-bold">2. Find a Match</h4>

              <p className="text-muted">
                Browse available clothes and find something
                you would like to swap.
              </p>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card border-0 shadow-sm h-100 p-4 text-center">
              <div className="fs-1 mb-3">🤝</div>

              <h4 className="fw-bold">3. Send a Swap Request</h4>

              <p className="text-muted">
                Send a request, discuss the swap and confirm
                the exchange with the other user.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default HowItWorks;