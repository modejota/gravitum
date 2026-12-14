Feature: Book I experiments
  Each experiment hides its result until the student makes a prediction.

  Scenario: The force stays locked until the guess is made
    Given I open "/gravity"
    And I look at the "force-lab" lab
    And I note the text of the "force-value"
    When I press "ArrowRight" on the slider "Distancia entre sus centros"
    Then I see the exact text "Haz tu predicción"
    And the button "Comprobar" is disabled
    When I pick the prediction "× 0,444"
    And I click the button "Comprobar"
    Then the status says "Acertaste."
    And the status says "1 de 1 predicción acertada"
    And the "force-value" differs from the noted text
    And I see the exact text "× 0,444"

  Scenario: A wrong guess says so and explains why
    Given I open "/gravity"
    And I look at the "weight-elsewhere" lab
    When I click the exact text "Más"
    And I click the button "Comprobar"
    Then the status says "No era esa."
    And the status says "Tu masa no cambia"

  Scenario: Newton's cannon fired at full speed escapes the Earth
    Given I open "/gravity"
    And I look at the "cannon-lab" lab
    When I press "End" on the slider "Velocidad de salida"
    And I click the exact text "Se aleja para siempre"
    And I click the button "Comprobar"
    Then the "cannon-outcome" area says "se aleja para siempre"

  Scenario: Choosing a chapter in the index jumps to it
    Given I open "/gravity"
    And I look inside the navigation "Capítulos"
    When I click the link "De la manzana a los planetas"
    Then the URL matches "#chapter-5$"
    And I see the section heading "De la manzana a los planetas" in view

  Scenario: Choosing the energy chapter in the index jumps to it
    Given I open "/gravity"
    And I look inside the navigation "Capítulos"
    When I click the link "Ligados o libres"
    Then the URL matches "#energy$"
    And I see the section heading "Ligados o libres" in view

  Scenario: Launching above the escape speed leaves the body free
    Given I open "/gravity"
    Then the "energy-verdict" area says "ligado a la Tierra"
    When I press "End" on the slider "Velocidad de lanzamiento"
    Then the "energy-verdict" area says "es libre"

  Scenario: The Kepler table compares the calculated and measured year of each planet
    Given I open "/gravity"
    Then I see the table "Periodo de cada planeta calculado solo con la ley de la gravitación y la masa del Sol, frente al medido."
    And the table "Periodo de cada planeta calculado solo con la ley de la gravitación y la masa del Sol, frente al medido." has a row for "Marte"
    And the table "Periodo de cada planeta calculado solo con la ley de la gravitación y la masa del Sol, frente al medido." has a row for "Saturno"

  Scenario: The solar system can be paused and resumed
    Given I open "/gravity"
    And I look inside the region "Capítulo V."
    When I click the button "Pausar el movimiento"
    Then I see the button "Poner en movimiento"
    When I click the button "Poner en movimiento"
    Then I see the button "Pausar el movimiento"

  Scenario: Every planet of the solar system is named in its legend
    Given I open "/gravity"
    And I look inside the region "Capítulo V."
    Then I see the list item "Mercurio"
    And I see the list item "Saturno"
