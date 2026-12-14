Feature: Orbit explorer
  The student searches for periodic orbits by choosing two launch velocities.

  Scenario: Refining a start near the figure eight closes the orbit and recognises it
    Given I open "/orbits/explorer"
    Then I see the text "Casi: vuelve cerca" within 15 seconds
    When I click the button "Afinar automáticamente"
    Then I see the text "Se cierra: has encontrado una órbita periódica." within 30 seconds
    And I see the link "Figura de ocho"
    And the option "Cerca de la figura de ocho" is not selected
    And the URL matches "vx=0\.33\d+&vy=0\.53\d+"
    When I click the button "Volver al punto de partida"
    Then the option "Cerca de la figura de ocho" is selected

  Scenario: Clicking a square of the return map measures that launch
    Given I open "/orbits/explorer"
    Then the text "Explorando salidas" disappears within 60 seconds
    When I click the top left corner of the return map
    Then the URL matches "vx=0\.0\d+&vy=0\.\d+"

  Scenario: A shared link starts the explorer from its velocities
    Given I open "/orbits/explorer?vx=0.464445&vy=0.396060"
    Then I see the text "Se cierra: has encontrado una órbita periódica." within 15 seconds
    And I see the link "Moth I"
    And no option is selected
