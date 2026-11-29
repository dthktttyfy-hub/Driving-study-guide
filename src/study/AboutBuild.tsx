export function AboutBuild() {
  const { version, buildDate, buildId } = __ROAD_READY_BUILD__
  return <section className="panel stack" aria-labelledby="about-build">
    <h2 id="about-build">About this build</h2>
    <p>Version <strong>v{version}</strong><br />
      Built <time dateTime={buildDate}>{buildDate.slice(0, 19).replace('T', ' ')} UTC</time><br />
      Build <code>{buildId}</code></p>
  </section>
}
